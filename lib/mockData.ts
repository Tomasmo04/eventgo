export interface Driver {
  name: string
  phone: string
  rating: number
  trips: number
}

export interface Trip {
  id: string
  eventName: string
  venue: string
  date: string
  day: string
  departureLocation: string
  departureTime: string
  price: number
  availableSeats: number
  totalSeats: number
  driver: Driver
  category: 'Concierto' | 'Fútbol' | 'Festival' | 'Cultural' | 'Teatro'
  notes?: string
  rawDate?: string   // YYYY-MM-DD para inputs tipo date en el formulario de edición
}

export const MOCK_TRIPS: Trip[] = [
  {
    id: '1',
    eventName: 'Partido Nacional vs DIM',
    venue: 'Estadio Atanasio Girardot',
    date: '25 Abr 2026',
    day: 'Sábado',
    departureLocation: 'Metro Parque Berrío',
    departureTime: '17:30',
    price: 8000,
    availableSeats: 3,
    totalSeats: 4,
    category: 'Fútbol',
    driver: { name: 'Carlos Mejía', phone: '300 123 4567', rating: 4.9, trips: 42 },
    notes: 'Salgo puntual. Llevo camiseta de Nacional.',
  },
  {
    id: '2',
    eventName: 'Concierto de Feid',
    venue: 'Estadio Atanasio Girardot',
    date: '18 Abr 2026',
    day: 'Sábado',
    departureLocation: 'Metro Industriales',
    departureTime: '18:00',
    price: 12000,
    availableSeats: 2,
    totalSeats: 4,
    category: 'Concierto',
    driver: { name: 'Laura Ríos', phone: '315 987 6543', rating: 4.7, trips: 18 },
    notes: 'Carro limpio, buen ambiente. Música de Feid en el camino 😄',
  },
  {
    id: '3',
    eventName: 'Concierto de Feid',
    venue: 'Estadio Atanasio Girardot',
    date: '18 Abr 2026',
    day: 'Sábado',
    departureLocation: 'Laureles — Estadio (Av. El Poblado)',
    departureTime: '17:45',
    price: 10000,
    availableSeats: 1,
    totalSeats: 3,
    category: 'Concierto',
    driver: { name: 'Andrés Torres', phone: '312 456 7890', rating: 4.8, trips: 31 },
  },
  {
    id: '4',
    eventName: 'Festival Estéreo Picnic',
    venue: 'Parque Norte, Medellín',
    date: '2 May 2026',
    day: 'Sábado',
    departureLocation: 'Metro Universidad',
    departureTime: '14:00',
    price: 15000,
    availableSeats: 3,
    totalSeats: 5,
    category: 'Festival',
    driver: { name: 'Valentina Cruz', phone: '304 321 0987', rating: 5.0, trips: 7 },
    notes: 'Cupo para camioneta Hilux. Hay maletero si traen carpas.',
  },
  {
    id: '5',
    eventName: 'Feria de las Flores — Desfile de Silleteros',
    venue: 'Carrera 50, Medellín',
    date: '10 Ago 2026',
    day: 'Domingo',
    departureLocation: 'El Poblado — Parque Lleras',
    departureTime: '08:30',
    price: 7000,
    availableSeats: 4,
    totalSeats: 4,
    category: 'Cultural',
    driver: { name: 'Juan Ospina', phone: '318 654 3210', rating: 4.6, trips: 55 },
    notes: 'Madrugamos pero vale la pena. Paso por Envigado si es necesario.',
  },
]

// Viajes que el usuario mock tiene como conductor
export const MY_PUBLISHED_TRIPS: Trip[] = [MOCK_TRIPS[0]]

// Viajes que el usuario mock tiene como pasajero
export const MY_BOOKED_TRIPS: Trip[] = [MOCK_TRIPS[1]]
