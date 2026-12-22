// Offline visibility for the flat room receivers. Static room triangles are
// split using binned surface area cost. Front and back faces both block rays.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <fstream>
#include <iostream>
#include <thread>
#include <vector>
using namespace std;

struct Vec {
  float x,y,z;
  float operator[](int i) const {return i==0?x:i==1?y:z;}
  Vec operator+(Vec v) const {return {x+v.x,y+v.y,z+v.z};}
  Vec operator-(Vec v) const {return {x-v.x,y-v.y,z-v.z};}
  Vec operator*(float f) const {return {x*f,y*f,z*f};}
  Vec operator*(Vec v) const {return {x*v.x,y*v.y,z*v.z};}
  Vec minPoint(Vec v) const {return {min(x,v.x),min(y,v.y),min(z,v.z)};}
  Vec maxPoint(Vec v) const {return {max(x,v.x),max(y,v.y),max(z,v.z)};}
  float dot(Vec v) const {return x*v.x+y*v.y+z*v.z;}
  Vec cross(Vec v) const {return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
  Vec unit() const {return *this*(1.f/sqrt(dot(*this)));}
};
istream& operator>>(istream& in,Vec& v){return in>>v.x>>v.y>>v.z;}

struct Ray {
  Vec at,dir,inv;
  Ray(Vec p,Vec d):at(p),dir(d),inv{1/(d.x+1e-19f),1/(d.y+1e-19f),1/(d.z+1e-19f)}{}
};

struct Box {
  Vec lo{1e6,1e6,1e6},hi{-1e6,-1e6,-1e6};
  void add(Vec p){lo=lo.minPoint(p);hi=hi.maxPoint(p);}
  void add(Box b){lo=lo.minPoint(b.lo);hi=hi.maxPoint(b.hi);}
  float cost(int n) const {
    const Vec b=hi-lo;
    return (b.x*b.y+b.y*b.z+b.x*b.z)*n;
  }
  bool hit(const Ray& r,float limit) const {
    const Vec a=(lo-r.at)*r.inv,b=(hi-r.at)*r.inv;
    const Vec near=a.minPoint(b),far=a.maxPoint(b);
    return max(max(near.x,near.y),max(near.z,0.f))<=min(min(far.x,far.y),min(far.z,limit));
  }
};
struct Triangle {
  Vec p,a,b;
  void intersect(const Ray& ray,float& limit) const {
    const Vec q=ray.dir.cross(b);
    const float det=q.dot(a);
    if(abs(det)<1e-12f)return;
    const Vec diff=ray.at-p;
    const float u=q.dot(diff)/det;
    if(u<0||u>1)return;
    const Vec cross=diff.cross(a);
    const float v=ray.dir.dot(cross)/det;
    if(v<0||u+v>1)return;
    const float t=b.dot(cross)/det;
    if(t>.00005f&&t<limit)limit=t;
  }
};
struct Primitive {Box box; Vec center; Triangle tri;};
struct Node {Box box;int offset,count,axis;};
struct BVH {
  vector<Node> nodes;
  vector<Triangle> triangles;

  void build(Primitive* items,int n){
    const int index=nodes.size();
    Box bounds,centers;
    for(int i=0;i<n;i++){bounds.add(items[i].box);centers.add(items[i].center);}
    nodes.push_back({bounds,int(triangles.size()),n,0});
    float cost=bounds.cost(n-1);
    int axis=-1;
    float split=0;
    if(n>4)for(int a=0;a<3;a++){
      constexpr int K=12;
      const float left=centers.lo[a],step=(centers.hi[a]-left)/K;
      if(step<1e-6f)continue;
      Box box[K]; int count[K]={};
      for(int i=0;i<n;i++){
        const int k=min(K-1,int((items[i].center[a]-left)/step));
        box[k].add(items[i].box);
        count[k]++;
      }
      float tail[K];
      Box region;
      int num=0;
      for(int i=K-1;i>0;i--){
        region.add(box[i]);num+=count[i];tail[i]=region.cost(num);
      }
      region=Box();num=0;
      for(int i=0;i<K-1;i++){
        region.add(box[i]);num+=count[i];
        const float price=region.cost(num)+tail[i+1];
        if(price<cost){axis=a;split=left+step*(i+1);cost=price;}
      }
    }
    if(axis>=0){
      const int mid=partition(items,items+n,[&](const Primitive& p){return p.center[axis]<split;})-items;
      if(mid>0&&mid<n){
        build(items,mid);
        nodes[index]={bounds,int(nodes.size()),0,axis};
        build(items+mid,n-mid);
        return;
      }
    }
    for(int i=0;i<n;i++)triangles.push_back(items[i].tri);
  }
  explicit BVH(const string& file){
    vector<Primitive> prim;
    ifstream raw(file,ios::binary);
    Vec pts[3];
    while(raw.read(reinterpret_cast<char*>(pts),sizeof pts)){
      Box b;
      for(const auto& point:pts)b.add(point);
      prim.push_back({b,(b.lo+b.hi)*.5f,{pts[0],pts[1]-pts[0],pts[2]-pts[0]}});
    }
    if(prim.empty())throw runtime_error("Empty scene");
    build(prim.data(),prim.size());
    cerr<<triangles.size()<<" triangles in "<<nodes.size()<<" nodes\n";
  }
  float trace(const Ray& r,float limit) const {
    int stack[96],depth=0,index=0;
    for(;;){
      const auto& node=nodes[index];
      if(node.box.hit(r,limit)){
        if(!node.count){
          const bool reverse=r.dir[node.axis]<0;
          stack[depth++]=reverse?index+1:node.offset;
          index=reverse?node.offset:index+1;
          continue;
        }
        for(int i=0;i<node.count;i++)triangles[node.offset+i].intersect(r,limit);
      }
      if(!depth)return limit;
      index=stack[--depth];
    }
  }
};

struct Frame {
  string name;
  int width,height;
  Vec origin,u,v,n;
  vector<float> data;
};

// Cosine-weighted stratified directions. The azimuth is scrambled per pixel.
// Nearby occlusion near the floor gets an additional broad window lobe.
float visibility(const BVH& scene,const Frame& f,const Vec p,int samples,float scramble){
  const Vec u=f.u.unit(),v=f.v.unit();
  float shadow=0,weight=0;
  for(int i=0;i<samples;i++){
    const float t=(i+.5f)/samples,phi=6.2831853f*(i*.618034f+scramble);
    const Vec dir=f.n*sqrt(1-t)+(u*cos(phi)+v*sin(phi))*sqrt(t);
    const float distance=scene.trace({p,dir},1.7f);
    const float lateral=max(0.f,-dir.z);
    const float w=1+1.25f*lateral*lateral;
    const float falloff=max(0.f,1-distance/1.7f);
    shadow+=w*falloff*falloff;
    weight+=w;
  }
  return shadow/weight;
}

// Integrate the fractional visibility of both area lights, including the
// projected solid angle and foreshortening at the surface and the window.
float skyVisibility(const BVH& scene,const Frame& f,Vec p,int n,float seed){
  float lit=.00001f,total=.00001f;
  int split=n*3/4;
  for(int i=0;i<n;i++){
    bool front=i<split;
    float x=fmod((front?i+.5f:i-split+.5f)/(front?split:n-split)+seed,1.f)-.5f;
    float y=fmod(i*.61803399f+seed*91.52f,1.f)-.5f;
    Vec d=(front?Vec{x*5.77f,1.365f+y*2.58f,-3.174f}:Vec{3.06f,1.365f+y*2.58f,-2.237f+x*1.55f})-p;
    float dd=max(.016f,d.dot(d));
    float factor=max(0.f,d.dot(f.n))*(front?-d.z:.555f*d.x)/(dd*dd);
    if(factor<=0.f)continue;
    total+=factor;
    if(scene.trace({p,d},1.f)>=1.f)lit+=factor;
  }
  return lit/total;
}

void render(const BVH& scene,Frame& f,int samples,bool sky=false){
  f.data.resize(f.width*f.height);
  atomic<int> row{0};
  const auto worker=[&](){
    int y;
    while((y=row++)<f.height){
      for(int x=0;x<f.width;x++){
        const int i=y*f.width+x;
        unsigned hash=unsigned(i)*2246822519u;
        hash=(hash^(hash>>16))*3266489917u;
        const Vec pos=f.origin+f.u*((x+.5f)/f.width)+f.v*((y+.5f)/f.height)+f.n*.0013f;
        const float seed=hash*2.3283064e-10f;
        f.data[i]=sky?skyVisibility(scene,f,pos,samples,seed):visibility(scene,f,pos,samples,seed);
      }
    }
  };
  vector<thread> threads;
  for(unsigned i=0;i<min(12u,max(1u,thread::hardware_concurrency()));i++)threads.emplace_back(worker);
  for(auto& t:threads)t.join();
  // A small range-aware filter reduces sampling noise without flattening the
  // transition from leg contact to a floor lit through the neighbouring gap.
  ofstream out(f.name+".pgm",ios::binary);
  out<<"P5\n"<<f.width<<" "<<f.height<<"\n255\n";
  for(int y=0;y<f.height;y++)for(int x=0;x<f.width;x++){
    const float center=f.data[y*f.width+x];
    float sum=0,weight=0;
    for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){
      const int i=clamp(y+dy,0,f.height-1)*f.width+clamp(x+dx,0,f.width-1);
      const float gap=f.data[i]-center;
      const float w=exp(-(sky?.29f:.39f)*(dx*dx+dy*dy)-(sky?6:48)*gap*gap);
      sum+=f.data[i]*w;weight+=w;
    }
    const float ao=sum/weight;
    const float visible=sky?ao:.048f+.952f*exp(-ao*(1.82f+1.18f*ao));
    out.put(char(round(255*visible)));
  }
  cerr<<f.name<<" "<<f.width<<"x"<<f.height<<"\n";
}
int main(int argc,char** argv){
  if(argc!=3)return 1;
  BVH scene(argv[1]);
  Frame f;
  const int samples=max(1,stoi(argv[2]));
  while(cin>>f.name>>f.width>>f.height>>f.origin>>f.u>>f.v>>f.n){
    render(scene,f,samples);
    f.width=max(1,f.width/3);
    f.height=max(1,f.height/3);
    f.name+="-sky";
    render(scene,f,max(32,samples*2),true);
  }
}
