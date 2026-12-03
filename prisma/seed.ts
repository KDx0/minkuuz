import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main(){
  /* Single global world — created only once, never overwritten. */
  if (!(await prisma.world.findFirst())) {
    await prisma.world.create({data:{}})
    await prisma.lifeHistory.create({data:{title:'A new beginning',description:'Minku was found beside a roadside dustbin.'}})
    await prisma.activity.create({data:{type:'history',message:'Minku began his life beside a roadside dustbin.'}})
  }

  /* Products — seeded only when the store is empty. */
  if ((await prisma.product.count()) === 0) {
    await prisma.product.createMany({data:[
      {name:'First Shirt',category:'cloths',segment:'cloths',description:'A simple shirt to replace Minku’s bare chest.',price:30,owned:false,effects:{happiness:5,health:2}},
      {name:'Fruit Meal',category:'food',segment:'food',description:'Fresh fruit restores Minku’s hunger and energy.',price:20,effects:{hunger:20,energy:15,health:5}},
      {name:'Bus Ticket',category:'travel',segment:'travel',description:'A ride across town that lifts Minku’s spirits.',price:60,effects:{happiness:20,health:3}},
      {name:'School Book',category:'education',segment:'education',description:'Books and lessons that help Minku learn.',price:45,effects:{education:15,health:3}},
      {name:'Little Toy Car',category:'car',segment:'car',description:'A shiny toy car for Minku to enjoy.',price:120,effects:{happiness:10,health:2}},
      {name:'Family House',category:'house',segment:'house',comingSoon:true,description:'A safe home for Minku. Coming soon.',price:500,effects:{happiness:25,health:8}},
    ]})
  }

  /* Configurable coin packages (admin editable). */
  if ((await prisma.coinPackage.count()) === 0) {
    await prisma.coinPackage.createMany({data:[
      {coins:50,priceInr:49,label:'Starter'},
      {coins:100,priceInr:89,label:'Helper'},
      {coins:250,priceInr:199,label:'Supporter',popular:true},
      {coins:500,priceInr:379,label:'Champion'},
      {coins:1000,priceInr:699,label:'Guardian'},
    ]})
  }

  /* Default world settings (admin editable). */
  const settings: Record<string,string> = {
    hungerDecaySeconds: '120',
    healthDecaySeconds: '1200',
    happinessDecaySeconds: '300',
    energyDecaySeconds: '600',
    educationDecaySeconds: '3600',
    timezone: 'Asia/Kolkata',
    maintenance: 'false',
    purchasesPaused: 'false',
  }
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value } })
  }

  /* Free tasks — seeded only when none exist. */
  if ((await prisma.task.count()) === 0) {
    await prisma.task.createMany({data:[
      {title:'Daily check-in',description:'Visit Minku and see how he is doing today.',reward:5,frequency:'daily'},
      {title:'Share Minku’s story',description:'Tell one friend about Minku’s journey.',reward:10,frequency:'daily'},
      {title:'Feed a wish',description:'Help plan Minku’s next meal idea.',reward:8,frequency:'daily'},
      {title:'Weekly helper',description:'Support the community once this week.',reward:25,frequency:'weekly'},
    ]})
  }

  /* Starter community events. */
  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({data:[
      {title:'First Shirt Campaign',description:'The community raises coins to buy Minku his very first shirt.',target:30,reward:'Minku wears his first shirt',status:'active'},
      {title:'First Proper Meal',description:'Everyone chips in to give Minku his first full meal.',target:20,reward:'Minku is no longer hungry',status:'active'},
      {title:'Build His First Home',description:'A large collective effort to give Minku a safe place to live.',target:500,reward:'A home of his own',status:'active'},
    ]})
  }
}
main().finally(()=>prisma.$disconnect())
