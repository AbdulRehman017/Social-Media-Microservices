import amqp from 'amqplib'
import logger  from './logger.js'

let connection= null
let channel=null;
const EXCHANGE_NAME='facebook-event'

async function connectToRabbitMQ(){
    try {
        connection = await amqp.connect(process.env.RABBITMQ_URL)
        channel = await connection.createChannel()

        await channel.assertExchange(EXCHANGE_NAME, 'topic', {durable:false})
        logger.info("Connected to rabbitmq")
        return channel
    } catch (error) {
        logger.error('Error connecting to rabbit mq',e)
    }
}


async function publishEvent(routingKey,message){
    if(!channel){
        await connectToRabbitMQ()
    }
    channel.publish(EXCHANGE_NAME,routingKey, Buffer.from(JSON.stringify(message)) )
    logger.info(`Event published: ${routingKey}`)
}

async function consumeEvent(routingkey,callback){
      if(!channel){
        await connectToRabbitMQ()
    }

    const q= await channel.assertQueue("",{exclusive:true})
    await channel.bindQueue(q.queue,EXCHANGE_NAME,routingkey)
    channel.consume(q.queue,(msg)=>{
        if(msg!==null){
            const content = JSON.parse(msg.content.toString())
             callback(content)
             channel.ack(msg)
        }
    })
 
    logger.info(`Subscribe to event : ${routingkey}`)
}
export {connectToRabbitMQ, publishEvent, consumeEvent}