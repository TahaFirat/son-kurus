export const districts=['İskele','Çarşı','Hanlar','Atölyeler','Yokuş','Son Durak'] as const
export const DISTRICT_SIZE=5
export const BLOCK_COUNT=districts.length*DISTRICT_SIZE
export const STREET_END=(BLOCK_COUNT-1)*12+5
export const isStop=(zone:number)=>Number.isInteger(zone)&&zone>=0&&zone<BLOCK_COUNT&&(zone%DISTRICT_SIZE===0||zone%DISTRICT_SIZE===3)

// Geçit, duraktaki otobüsün kapısının önünde kalmasın.
export const hasCrossing=(zone:number)=>zone%DISTRICT_SIZE===2
export const CROSSING_OFFSET=-4.1
