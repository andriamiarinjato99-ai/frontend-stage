import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import { API_BASE } from './api'

// ws://localhost:8081/ws (wss:// si l'API est en https)
const WS_URL = API_BASE.replace(/^http/, 'ws') + '/ws'

/**
 * S'abonne à des destinations STOMP et appelle onEvent(données, destination) à chaque message.
 * Se reconnecte tout seul. Renvoie true tant que la connexion est ouverte.
 */
export function useRealtime(topics, onEvent) {
  const [connected, setConnected] = useState(false)
  const handler = useRef(onEvent)

  useEffect(() => {
    handler.current = onEvent
  })

  const key = topics.join('|')

  useEffect(() => {
    const client = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 5000,
    })

    client.onConnect = () => {
      setConnected(true)
      key.split('|').forEach((topic) => {
        client.subscribe(topic, (message) => {
          let data = null
          try {
            data = JSON.parse(message.body)
          } catch {
            // message non JSON : on le transmet vide, l'événement suffit à déclencher un rechargement
          }
          handler.current(data, topic)
        })
      })
    }
    client.onWebSocketClose = () => setConnected(false)
    client.onStompError = () => setConnected(false)

    client.activate()
    return () => {
      client.deactivate()
    }
  }, [key])

  return connected
}