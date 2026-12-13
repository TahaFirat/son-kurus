// Five columns, seven rows. Dots and cedillas occupy their own rows outside the cap height.
const letters:Record<string,number[]>={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
  T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],
  Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],'&':[12,18,20,8,21,18,13]
}
const signs=new Map<string,{path:Path2D,width:number}>()
export function streetLettering(ctx:CanvasRenderingContext2D,text:string,x:number,baseline:number,width:number){
  if(typeof Path2D==='undefined'){
    ctx.fillText(text,x,baseline,width)
    return
  }
  let sign=signs.get(text)
  if(!sign){
    const path=new Path2D()
    let pen=0
    const row=(bits:number,y:number)=>{
      for(let i=0;i<5;i++)if(bits&(16>>i))path.rect(pen+i,y,1,1)
    }
    for(const letter of text){
      if(letter===' '){pen+=3;continue}
      const glyph=letters[letter.normalize('NFD')[0]]
      if(!glyph){ctx.fillText(text,x,baseline,width);return}
      if(letter==='İ')row(4,-2)
      if(letter==='Ü'||letter==='Ö')row(10,-2)
      if(letter==='Ğ'){row(17,-3);row(14,-2)}
      if(letter==='Ş'||letter==='Ç'){row(4,7);row(8,8)}
      glyph.forEach(row)
      pen+=6
    }
    sign={path,width:pen-1}
    signs.set(text,sign)
  }
  ctx.save()
  ctx.translate(Math.round(x-sign.width/2),Math.round(baseline)-7)
  ctx.fill(sign.path)
  ctx.restore()
}
