/**
 * Son Kuruş - World Data
 * This file contains the structural data for neighborhoods, quests, item definitions,
 * and branching story arcs.
 */

export type NeighborhoodType = 'BALAT' | 'KADIKOY' | 'GALATA' | 'BEŞİKTAŞ' | 'ÜSKÜDAR' | 'EYÜP';

export interface ItemDefinition {
    id: string;
    name: string;
    category: 'food' | 'material' | 'tool' | 'clothing' | 'document';
    weight: number; // kg
    durability?: number; // Max durability
    value: number; // Base price in TL
    effect?: {
        stat: string;
        amount: number;
    };
    description: string;
}

export interface QuestStep {
    id: string;
    description: string;
    requirement: {
        item?: string;
        amount?: number;
        skill?: string;
        level?: number;
        neighborhood?: NeighborhoodType;
    };
    reward: {
        money?: number;
        hope?: number;
        exp?: number;
        item?: string;
    };
    nextSteps: string[];
}

export interface Quest {
    id: string;
    title: string;
    neighborhood: NeighborhoodType;
    startingNPC: string;
    steps: Record<string, QuestStep>;
    branchingChoices?: Record<string, {
        choiceText: string;
        leadsToStep: string;
        impact: { hope?: number; relation?: number };
    }>;
}

export interface Neighborhood {
    id: NeighborhoodType;
    name: string;
    atmosphere: string;
    palette: { primary: string; secondary: string; accent: string };
    buildings: string[];
    ambientSounds: string[];
    difficultyMultiplier: number;
}

export const NEIGHBORHOODS: Record<NeighborhoodType, Neighborhood> = {
    BALAT: {
        id: 'BALAT',
        name: 'Balat',
        atmosphere: 'Renkli ama hüzünlü, dar sokaklar, tarihi doku.',
        palette: { primary: '#c2410c', secondary: '#fcd34d', accent: '#fbbf24' },
        buildings: ['ANTİKA_DÜKKANI', 'ESKİ_KİLİSE', 'MAHALLE_KAHVESİ', 'SAHAFLAR'],
        ambientSounds: ['distant_children_playing', 'wind_through_alley'],
        difficultyMultiplier: 1.0,
    },
    KADIKOY: {
        id: 'KADIKOY',
        name: 'Kadıköy',
        atmosphere: 'Kaotik, modern, sanat dolu ve kalabalık.',
        palette: { primary: '#1e3a8a', secondary: '#60a5fa', accent: '#ffffff' },
        buildings: ['MODERN_SANAT_GALERİSİ', 'PLAKÇI', 'CAFE_BOOKSTORE', 'FERİBOT_İSKELESİ'],
        ambientSounds: ['crowd_chatter', 'seagulls', 'traffic_hum'],
        difficultyMultiplier: 1.2,
    },
    GALATA: {
        id: 'GALATA',
        name: 'Galata',
        atmosphere: 'Dik yokuşlar, taş duvarlar, gizemli pasajlar.',
        palette: { primary: '#4b5563', secondary: '#9ca3af', accent: '#facc15' },
        buildings: ['KULE_ETRAFI', 'TAŞ_HANLAR', 'KUYUMCU_PASAJI', 'BUTİK_OTEL'],
        ambientSounds: ['footsteps_on_stone', 'distant_bell'],
        difficultyMultiplier: 1.1,
    },
    BEŞİKTAŞ: {
        id: 'BEŞİKTAŞ',
        name: 'Beşiktaş',
        atmosphere: 'Hareketli çarşı, askerî disiplin ve deniz havası.',
        palette: { primary: '#064e3b', secondary: '#34d399', accent: '#ecfdf5' },
        buildings: ['ÇARŞI_MERKEZ', 'ASKERÎ_KAMPÜS', 'DENİZ_MUZESİ', 'PAZAR_YERİ'],
        ambientSounds: ['market_shouts', 'ship_horn'],
        difficultyMultiplier: 1.0,
    },
    ÜSKÜDAR: {
        id: 'ÜSKÜDAR',
        name: 'Üsküdar',
        atmosphere: 'Sakin, manzaralı, geleneksel ve huzurlu.',
        palette: { primary: '#7c2d12', secondary: '#fdba74', accent: '#fff7ed' },
        buildings: ['SALİCE_CAMİİ', 'SAHİL_YÜRÜYÜŞÜ', 'GÜL_BAHÇESİ', 'KÜTÜPHANE'],
        ambientSounds: ['waves_lapping', 'prayer_call_distant'],
        difficultyMultiplier: 0.9,
    },
    EYÜP: {
        id: 'EYÜP',
        name: 'Eyüp',
        atmosphere: 'Spiritüel, yoğun ziyaretçi trafiği, mistik.',
        palette: { primary: '#1e40af', secondary: '#bfdbfe', accent: '#f8fafc' },
        buildings: ['SULTAN_KÜLLİYESİ', 'GÜL_SATIŞ_TEZGAHLARI', 'KADİRGÜL', 'SIRA_DÜKKANLAR'],
        ambientSounds: ['incense_burning_hiss', 'soft_chanting'],
        difficultyMultiplier: 1.1,
    },
};

export const ITEMS: Record<string, ItemDefinition> = {
    SIMIT: { id: 'SIMIT', name: 'Susamlı Simit', category: 'food', weight: 0.1, value: 10, effect: { stat: 'Hunger', amount: -20 }, description: 'İstanbul\'un klasik sabah kahvaltısı.' },
    EKMEK: { id: 'EKMEK', name: 'Somun Ekmek', category: 'food', weight: 0.2, value: 8, effect: { stat: 'Hunger', amount: -15 }, description: 'Basit ama doyurucu.' },
    CORBA: { id: 'CORBA', name: 'Mercimek Çorbası', category: 'food', weight: 0.4, value: 25, effect: { stat: 'Temperature', amount: 15 }, description: 'İçinizi ısıtan sıcak bir kase.' },
    METAL_SCRAP: { id: 'METAL_SCRAP', name: 'Metal Hurda', category: 'material', weight: 1.5, value: 5, description: 'Paslı metal parçaları.' },
    PAPER_SCRAP: { id: 'PAPER_SCRAP', name: 'Kağıt Parçaları', category: 'material', weight: 0.1, value: 2, description: 'Eski gazete veya defter sayfaları.' },
    ELECTRONIC_WASTE: { id: 'ELECTRONIC_WASTE', name: 'Elektronik Atık', category: 'material', weight: 0.8, value: 15, description: 'Boş devre kartları ve kablolar.' },
    WOOD: { id: 'WOOD', name: 'Odun Parçası', category: 'material', weight: 1.0, value: 4, description: 'Yakacak veya inşaat için uygun.' },
    TAPE: { id: 'TAPE', name: 'Gri Bant', category: 'tool', weight: 0.2, value: 12, description: 'Her şeyi tutturabilen mucize bant.' },
    WIRE: { id: 'WIRE', name: 'Bakır Tel', category: 'tool', weight: 0.1, value: 10, description: 'Elektrik iletimi veya bağlama için.' },
    UMBRELLA: { id: 'UMBRELLA', name: 'Siyah Şemsiye', category: 'clothing', weight: 0.5, value: 40, description: 'Yağmurdan korur ancak rüzgarda ters dönebilir.' },
    RADIO: { id: 'RADIO', name: 'El Radyosu', category: 'tool', weight: 0.6, value: 60, description: 'Dünyadan haber almak için tek penceren.' },
    GUITAR: { id: 'GUITAR', name: 'Akustik Gitar', category: 'tool', weight: 2.0, value: 150, description: 'Sokaklarda ruhunu satmak isteyenlere.' },
    HEATER: { id: 'HEATER', name: 'Taşınabilir Soba', category: 'tool', weight: 5.0, value: 200, description: 'Donmamak için şart.' },
    TOOLKIT: { id: 'TOOLKIT', name: 'Alet Çantası', category: 'tool', weight: 3.0, value: 120, description: 'Tamirat işlerinin olmazsa olmazı.' },
    THERMOS: { id: 'THERMOS', name: 'Çelik Termos', category: 'tool', weight: 0.7, value: 45, description: 'Çayı saatlerce sıcak tutar.' },
    ID_CARD: { id: 'ID_CARD', name: 'Kimlik Kartı', category: 'document', weight: 0.01, value: 0, description: 'Resmi işlemlerde gerekli temel belge.' },
    RESUME: { id: 'RESUME', name: 'Güncellenmiş CV', category: 'document', weight: 0.01, value: 0, description: 'Yeni bir başlangıç için kapıları açar.' },
};

export const QUESTS: Record<string, Quest> = {
    FIRST_STEP: {
        id: 'FIRST_STEP',
        title: 'İlk Adımlar',
        neighborhood: 'BALAT',
        startingNPC: 'Mahallenin Bilgesi',
        steps: {
            START: {
                id: 'START',
                description: 'Bilge amca senden çevredeki çöplerden bazı metalleri toplamanı istiyor.',
                requirement: { item: 'METAL_SCRAP', amount: 5 },
                reward: { money: 20, hope: 5 },
                nextSteps: ['DELIVER'],
            },
            DELIVER: {
                id: 'DELIVER',
                description: 'Topladığın hurdaları teslim et ve hayat hakkında bir tavsiye al.',
                requirement: {},
                reward: { exp: 10, hope: 10 },
                nextSteps: [],
            },
        },
    },
    MUSICIAN_MEMORIES: {
        id: 'MUSICIAN_MEMORIES',
        title: 'Kaybolan Notalar',
        neighborhood: 'KADIKOY',
        startingNPC: 'Eski Plakçı',
        steps: {
            FIND_RECORD: {
                id: 'FIND_RECORD',
                description: 'Plakçı, nadir bir plağın Galata\'daki bir antikacıda olduğunu hatırlıyor.',
                requirement: { neighborhood: 'GALATA' },
                reward: { hope: 5 },
                nextSteps: ['RETRIEVE'],
            },
            RETRIEVE: {
                id: 'RETRIEVE',
                description: 'Plağı bul ve Kadıköy\'e geri getir.',
                requirement: { item: 'VINYL_RECORD', amount: 1 },
                reward: { money: 50, exp: 20 },
                nextSteps: ['FINISH'],
            },
            FINISH: {
                id: 'FINISH',
                description: 'Plak çalmaya başladığında, şehrin sesi değişti.',
                requirement: {},
                reward: { hope: 20 },
                nextSteps: [],
            },
        },
    },
};
