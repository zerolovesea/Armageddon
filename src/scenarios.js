// Fog density, incident light and fill are tuned independently for each time of day.
export const scenarios = [
  {id:'flood',title:'城市洪灾',
    fog:0x9eafb3,density:.0091,sky:.79,sun:0xffd29c,power:4.27,dir:[-.38,.47,-1],hemi:0xd5ecff,fill:.97,ambient:.34,grade:[.87,1,1.13]},
  {id:'snow',title:'极寒暴雪',
    fog:0xc3d6e4,density:.0175,sky:1.38,sun:0xe0efff,power:1.22,dir:[-.8,.43,-.86],hemi:0xccdeff,fill:1.85,ambient:.47,grade:[.78,.93,1.16]},
  {id:'zombie',title:'丧尸围城',
    fog:0x9d9080,density:.015,sky:.23,sun:0xffad72,power:2.1,dir:[-.21,.5,-1],hemi:0xc1cfda,fill:.8,ambient:.22,grade:[1.02,.94,.83]},
  {id:'heat',title:'极端酷热',
    fog:0xffc17a,density:.015,sky:2.3,sun:0xffb15a,power:7.7,dir:[.76,1,-.59],hemi:0xffce9f,fill:1.48,ambient:.51,grade:[1.24,.85,.54]},
  {id:'drought',title:'大地干旱',
    fog:0xdab691,density:.009,sky:.85,sun:0xffedcb,power:4.2,dir:[-.77,.86,.23],hemi:0xffeacf,fill:1.48,ambient:.4,grade:[1.16,1,.79]},
  {id:'gas',title:'毒雾泄漏',
    fog:0x9da77d,density:.023,sky:.54,sun:0xf0ffb8,power:1.74,dir:[.45,.77,-.89],hemi:0xc2d8ac,fill:1.14,ambient:.27,grade:[.87,1.07,.65]},
  {id:'tornado',title:'超级龙卷',
    fog:0x8d979d,density:.013,sky:.55,sun:0xd6e4f3,power:1.85,dir:[.8,.49,-1],hemi:0xb9c7d3,fill:1.05,ambient:.34,grade:[.8,.92,1.06]},
  {id:'impact',title:'陨石撞击',
    fog:0xc36b4e,density:.017,sky:.26,sun:0xff7a3a,power:3.8,dir:[.31,.42,-1],hemi:0xebb3a6,fill:.63,ambient:.17,grade:[1.16,.76,.71]}
]
