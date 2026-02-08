// 'use client'

// import { wagmiAdapter, projectId } from '@/config'
// import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
// import { createAppKit } from '@reown/appkit/react'
// import { mainnet, sepolia } from '@reown/appkit/networks'
// import React, { type ReactNode } from 'react'
// import { cookieToInitialState, WagmiProvider, type Config } from 'wagmi'

// // Set up queryClient
// const queryClient = new QueryClient()

// if (!projectId) {
//     throw new Error('Project ID is not defined')
// }

// // Create the modal
// const metadata = {
//     name: 'TickKet',
//     description: 'Decentralized Event Ticketing Platform',
//     url: 'https://tickket.vercel.app', // origin must match your domain & subdomain
//     icons: ['https://avatars.githubusercontent.com/u/37784886']
// }

// createAppKit({
//     adapters: [wagmiAdapter],
//     projectId,
//     networks: [mainnet, sepolia],
//     defaultNetwork: sepolia,
//     metadata: metadata,
//     features: {
//         analytics: true // Optional - defaults to your Cloud configuration
//     }
// })

// export default function Web3ModalProvider({
//     children,
//     cookies
// }: {
//     children: ReactNode
//     cookies: string | null
// }) {
//     const initialState = cookieToInitialState(wagmiAdapter.wagmiConfig as Config, cookies)

//     return (
//         <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
//             <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
//         </WagmiProvider>
//     )
// }


// 'use client'

// import { wagmiAdapter, projectId } from '@/config'
// import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
// import { createAppKit } from '@reown/appkit/react'
// import { mainnet, sepolia } from '@reown/appkit/networks'
// import React, { type ReactNode } from 'react'
// import { cookieToInitialState, WagmiProvider, type Config } from 'wagmi'

// // Set up queryClient
// const queryClient = new QueryClient()

// if (!projectId) {
//     throw new Error('Project ID is not defined')
// }

// // Create the modal
// const metadata = {
//     name: 'TickKet',
//     description: 'Decentralized Event Ticketing Platform',
//     url: 'https://tickket.vercel.app', // origin must match your domain & subdomain
//     icons: ['https://avatars.githubusercontent.com/u/37784886']
// }

// createAppKit({
//     adapters: [wagmiAdapter],
//     projectId,
//     networks: [mainnet, sepolia],
//     defaultNetwork: sepolia,
//     metadata: metadata,
//     features: {
//         analytics: true // Optional - defaults to your Cloud configuration
//     }
// })

// // ✅ Fixed Web3ModalProvider
// export default function Web3ModalProvider({ children }: { children: ReactNode }) {
//     // Only parse cookies in the browser
//     const initialState =
//         typeof window !== 'undefined'
//             ? cookieToInitialState(
//                   wagmiAdapter.wagmiConfig as Config,
//                   decodeURIComponent(document.cookie || '')
//               )
//             : undefined

//     return (
//         <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
//             <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
//         </WagmiProvider>
//     )
// }


'use client'

import { wagmiAdapter, projectId } from '@/config'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createAppKit } from '@reown/appkit/react'
import { mainnet, sepolia } from '@reown/appkit/networks'
import React, { type ReactNode } from 'react'
import { WagmiProvider, type Config } from 'wagmi'

const queryClient = new QueryClient()

if (!projectId) {
  throw new Error('Project ID is not defined')
}

const metadata = {
  name: 'TickKet',
  description: 'Decentralized Event Ticketing Platform',
  url: 'https://tickket.vercel.app',
  icons: ['https://avatars.githubusercontent.com/u/37784886'],
}

createAppKit({
  adapters: [wagmiAdapter],
  projectId,
  networks: [mainnet, sepolia],
  defaultNetwork: sepolia,
  metadata,
  features: {
    analytics: true,
  },
})

export default function Web3ModalProvider({
  children,
}: {
  children: ReactNode
}) {
  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig as Config}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}
