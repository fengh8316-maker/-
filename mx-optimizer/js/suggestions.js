/**
 * suggestions.js - Built-in keyword suggestion library for Amazon Mexico
 * Organized by category, with preset search volumes and competition levels
 */
const KEYWORD_SUGGESTIONS = {
    electronics: {
        name: 'Electrónicos / 电子产品',
        keywords: [
            { word: 'cargador usb tipo c', volume: 8500, competition: 'high', category: 'core' },
            { word: 'cargador rapido 65w', volume: 6200, competition: 'high', category: 'core' },
            { word: 'cable usb c', volume: 12000, competition: 'high', category: 'core' },
            { word: 'adaptador corriente', volume: 4800, competition: 'medium', category: 'core' },
            { word: 'audifonos inalambricos', volume: 15000, competition: 'high', category: 'core' },
            { word: 'bocina bluetooth portatil', volume: 8900, competition: 'high', category: 'core' },
            { word: 'base carga inalambrica', volume: 5400, competition: 'medium', category: 'core' },
            { word: 'hub usb c multiple', volume: 3800, competition: 'medium', category: 'core' },
            { word: 'memoria usb 3.0', volume: 7200, competition: 'medium', category: 'core' },
            { word: 'mouse inalambrico', volume: 9800, competition: 'high', category: 'core' },
            { word: 'teclado inalambrico', volume: 6500, competition: 'medium', category: 'core' },
            { word: 'cargador portatil externo', volume: 11000, competition: 'high', category: 'core' },
            { word: 'cable hdmi 4k', volume: 4300, competition: 'medium', category: 'core' },
            { word: 'webcam camara', volume: 5600, competition: 'medium', category: 'core' },
            { word: 'soporte monitor ajustable', volume: 3200, competition: 'medium', category: 'longtail' },
            { word: 'cargador para laptop universal', volume: 2800, competition: 'medium', category: 'longtail' },
            { word: 'cable cargador rapido', volume: 4100, competition: 'medium', category: 'longtail' },
            { word: 'adaptador viajero universal', volume: 3500, competition: 'medium', category: 'scenario' },
            { word: 'organizador cables escritorio', volume: 2200, competition: 'low', category: 'scenario' },
            { word: 'base laptop plegable', volume: 2900, competition: 'low', category: 'longtail' },
            { word: 'cooler laptop portatil', volume: 1800, competition: 'low', category: 'longtail' },
            { word: 'cargador movil rapido', volume: 7500, competition: 'high', category: 'core' },
            { word: 'cable tipo c a hdmi', volume: 3100, competition: 'medium', category: 'longtail' },
            { word: 'adaptador audio bluetooth', volume: 2600, competition: 'low', category: 'longtail' },
            { word: 'cargador pared usb multiple', volume: 3400, competition: 'medium', category: 'scenario' },
        ]
    },
    home: {
        name: 'Hogar / 家居',
        keywords: [
            { word: 'organizador cocina', volume: 6500, competition: 'medium', category: 'core' },
            { word: 'soporte pared tv', volume: 4800, competition: 'medium', category: 'core' },
            { word: 'funda sofa elastico', volume: 5200, competition: 'medium', category: 'core' },
            { word: 'tapete antifatiga', volume: 3400, competition: 'low', category: 'core' },
            { word: 'luz led noche', volume: 7200, competition: 'high', category: 'core' },
            { word: 'botella agua termica', volume: 8800, competition: 'high', category: 'core' },
            { word: 'organizador baño', volume: 4100, competition: 'medium', category: 'core' },
            { word: 'ganchos adhesivos multisuperficie', volume: 2900, competition: 'medium', category: 'longtail' },
            { word: 'toallitas antibacteriales', volume: 6200, competition: 'high', category: 'core' },
            { word: 'dispensador jabon automatico', volume: 3500, competition: 'medium', category: 'core' },
            { word: 'cortina baño impermeable', volume: 2700, competition: 'low', category: 'longtail' },
            { word: 'almohada cervical memoria', volume: 4300, competition: 'medium', category: 'core' },
            { word: 'cojin lumbar silla', volume: 2800, competition: 'low', category: 'longtail' },
            { word: 'set tupper hermetico', volume: 3900, competition: 'medium', category: 'core' },
            { word: 'escurridor platos plegable', volume: 1500, competition: 'low', category: 'longtail' },
            { word: 'basurero automatico cocina', volume: 2100, competition: 'low', category: 'longtail' },
            { word: 'lampara recargable emergencia', volume: 1800, competition: 'low', category: 'scenario' },
            { word: 'funda colchon impermeable', volume: 3200, competition: 'medium', category: 'longtail' },
            { word: 'repisa cocina metal', volume: 1600, competition: 'low', category: 'longtail' },
        ]
    },
    accessories: {
        name: 'Accesorios / 配件',
        keywords: [
            { word: 'funda celular', volume: 25000, competition: 'high', category: 'core' },
            { word: 'protector pantalla', volume: 18000, competition: 'high', category: 'core' },
            { word: 'soporte celular coche', volume: 8200, competition: 'high', category: 'core' },
            { word: 'cargador coche usb', volume: 5400, competition: 'medium', category: 'core' },
            { word: 'soporte celular escritorio', volume: 3600, competition: 'medium', category: 'core' },
            { word: 'anillo soporte dedo celular', volume: 2800, competition: 'low', category: 'longtail' },
            { word: 'parlante ducha bluetooth', volume: 2400, competition: 'low', category: 'scenario' },
            { word: 'control remoto universal', volume: 3100, competition: 'medium', category: 'core' },
            { word: 'cargador inalambrico base', volume: 4500, competition: 'medium', category: 'core' },
            { word: 'estuche lapices organizador', volume: 1900, competition: 'low', category: 'scenario' },
            { word: 'llavero localizador bluetooth', volume: 1300, competition: 'low', category: 'longtail' },
            { word: 'soporte tablet cama', volume: 2200, competition: 'low', category: 'scenario' },
            { word: 'kit limpieza pantalla', volume: 1700, competition: 'low', category: 'scenario' },
            { word: 'base ventilacion laptop', volume: 1500, competition: 'low', category: 'longtail' },
            { word: 'set cargadores multiples cables', volume: 2300, competition: 'medium', category: 'longtail' },
        ]
    },
    sports: {
        name: 'Deportes / 运动户外',
        keywords: [
            { word: 'resistencia banda elastica', volume: 4800, competition: 'medium', category: 'core' },
            { word: 'estera yoga antideslizante', volume: 5600, competition: 'medium', category: 'core' },
            { word: 'rodillos masaje muscular', volume: 2900, competition: 'low', category: 'longtail' },
            { word: 'rodillera deportiva ajustable', volume: 3500, competition: 'medium', category: 'longtail' },
            { word: 'luz frontal recargable', volume: 4200, competition: 'medium', category: 'core' },
            { word: 'termo agua acero', volume: 5100, competition: 'medium', category: 'core' },
            { word: 'guantes gimnasio antideslizante', volume: 2800, competition: 'low', category: 'longtail' },
            { word: 'cuerda saltar ajustable', volume: 1900, competition: 'low', category: 'longtail' },
            { word: 'cinturon lumbar trabajo', volume: 2300, competition: 'low', category: 'scenario' },
            { word: 'set pesas ajustables', volume: 3100, competition: 'medium', category: 'core' },
            { word: 'toalla microfibra viaje', volume: 1600, competition: 'low', category: 'scenario' },
            { word: 'mochila deportiva impermeable', volume: 3800, competition: 'medium', category: 'core' },
        ]
    },
    kitchen: {
        name: 'Cocina / 厨房',
        keywords: [
            { word: 'pelador verduras', volume: 2800, competition: 'low', category: 'core' },
            { word: 'cuchillo cocina profesional', volume: 4500, competition: 'medium', category: 'core' },
            { word: 'termometro cocina digital', volume: 2100, competition: 'low', category: 'longtail' },
            { word: 'exprimidor manual electrico', volume: 3200, competition: 'medium', category: 'core' },
            { word: 'tabla cortar bambu', volume: 2600, competition: 'low', category: 'longtail' },
            { word: 'rallador cocina multiple', volume: 1400, competition: 'low', category: 'longtail' },
            { word: 'abrelatas electrico', volume: 1100, competition: 'low', category: 'scenario' },
            { word: 'set cuchillos cocina color', volume: 2900, competition: 'medium', category: 'longtail' },
            { word: 'tapa microondas salpicaduras', volume: 1800, competition: 'low', category: 'scenario' },
            { word: 'organizador cubiertos cajon', volume: 1500, competition: 'low', category: 'scenario' },
        ]
    },
    modifiers: {
        name: 'Modificadores / 修饰词',
        keywords: [
            { word: 'original certificado', volume: 3000, competition: 'medium', category: 'attribute' },
            { word: 'alta calidad', volume: 5000, competition: 'medium', category: 'attribute' },
            { word: 'resistente duradero', volume: 4200, competition: 'medium', category: 'attribute' },
            { word: 'envio rapido garantizado', volume: 2500, competition: 'low', category: 'attribute' },
            { word: 'facil de usar', volume: 3500, competition: 'low', category: 'attribute' },
            { word: 'universal compatible', volume: 3800, competition: 'medium', category: 'attribute' },
            { word: 'portatil ligero', volume: 2800, competition: 'low', category: 'attribute' },
            { word: 'impermeable resistente', volume: 3200, competition: 'medium', category: 'attribute' },
            { word: 'recargable bateria', volume: 4100, competition: 'medium', category: 'attribute' },
            { word: 'ajustable personalizado', volume: 1800, competition: 'low', category: 'attribute' },
            { word: 'inalambrico sin cables', volume: 5500, competition: 'high', category: 'attribute' },
            { word: 'multifuncional versatil', volume: 2100, competition: 'low', category: 'attribute' },
        ]
    },
    scenarios: {
        name: 'Escenarios / 场景词',
        keywords: [
            { word: 'para casa hogar', volume: 4000, competition: 'medium', category: 'scenario' },
            { word: 'para oficina trabajo', volume: 3500, competition: 'medium', category: 'scenario' },
            { word: 'para viaje vacaciones', volume: 2800, competition: 'low', category: 'scenario' },
            { word: 'para coche auto vehiculo', volume: 3100, competition: 'medium', category: 'scenario' },
            { word: 'para regalo mujer', volume: 4500, competition: 'medium', category: 'scenario' },
            { word: 'para regalo hombre', volume: 3800, competition: 'medium', category: 'scenario' },
            { word: 'para cocina', volume: 5000, competition: 'medium', category: 'scenario' },
            { word: 'para exteriores camping', volume: 2400, competition: 'low', category: 'scenario' },
            { word: 'para escuela universidad', volume: 2000, competition: 'low', category: 'scenario' },
            { word: 'para ejercicio gimnasio', volume: 2600, competition: 'low', category: 'scenario' },
        ]
    }
};

const CATEGORY_ORDER = ['electronics', 'home', 'accessories', 'sports', 'kitchen', 'modifiers', 'scenarios'];
