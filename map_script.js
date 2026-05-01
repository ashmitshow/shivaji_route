const { DeckGL, TripsLayer, TerrainLayer, ScatterplotLayer, FlyToInterpolator } = deck;
const { PathStyleExtension } = deck;

  const EVENTS = [
    { name: "Escape from Agra", lon: 78.0081, lat: 27.1767, day: 0, desc: "Sweets baskets departure", zoom: 10 },
    { name: "Mathura Reach", lon: 77.6737, lat: 27.4924, day: 2, desc: "Disguised as Sanyasis",  zoom: 8 },
    { name: "Crossing Vindhyas", lon: 79.4181, lat: 25.4484, day: 15, desc: "Tactical bypass of Mughal outposts",  zoom: 10 },
    { name: "Return to Raigad", lon: 73.4091, lat: 18.2348, day: 30, desc: "Coronation territory reached" , zoom:8}
  ];

  const START_DATE = new Date('1666-08-17');
  
  // Initialize state variables correctly
  let currentDay = 0; 
  let eventIndex = 0;
  let viewState = {
    longitude: 78.0081,
    latitude: 27.1767,
    zoom: 10,
    pitch: 45,
    bearing: 0
  };

  function formatDate(daysToAdd) {
    const d = new Date(START_DATE);
    d.setDate(d.getDate() + daysToAdd);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Define renderLayers FIRST so deckgl can call it
  function renderLayers (time, currentCoords){
    // 1. Calculate the segment for the dotted "Next Leg" line
    const nextEvent = EVENTS[(eventIndex + 1) % EVENTS.length];
    const currentEvent = EVENTS[eventIndex];
    
    // Create a simple path between current and next
    const nextLegPath = [
        {
        path: [[currentEvent.lon, currentEvent.lat, 0], [nextEvent.lon, nextEvent.lat, 1]],
        color: [255, 255, 255] // White for the dotted line
        }
    ];

    const layers = [
      new ScatterplotLayer({
        id: 'pointer',
        data: [currentCoords],
        getPosition: d => [d.lon, d.lat],
        getFillColor: [255, 153, 51, 150],
        getRadius: 100,
        radiusMinPixels: 15,
        stroked: true,
        getLineColor: [0, 229, 255], 
        lineWidthMinPixels: 2
      })
    ];

    if (eventIndex > 0) {
    const currentEvent = EVENTS[eventIndex];
    const prevEvent = EVENTS[eventIndex - 1];

    const connectionPath = [
      {
        path: [
          [prevEvent.lon, prevEvent.lat, 0], 
          [currentEvent.lon, currentEvent.lat, 1]
        ],
        color: [255, 255, 255] 
      }
    ];

    layers.push(
      new TripsLayer({
        id: 'connection-line',
        data: connectionPath,
        getPath: d => d.path,
        getTimestamps: d => d.path.map(p => p[2]),
        getColor: [244,196,48, 200], // Solid Saffron
        widthMinPixels: 4,
        trailLength: 1,
        currentTime: 1,
        opacity: 0.8
      })
    );
  }

    deckgl.setProps({ layers });
  };

  const deckgl = new DeckGL({
  container: 'container',
  viewState: viewState, 
  controller: true,
  mapStyle: 'https://tiles.stadiamaps.com/styles/stamen_terrain.json',
  
    // hide the non-required layers
    onLoad: () => {
  const map = deckgl.getMapboxMap();
  if (!map) return;

  // Wait for the specific 'styledata' event which confirms layers are accessible
  map.on('styledata', () => {
    const style = map.getStyle();
    if (!style || !style.layers) return;

    style.layers.forEach(layer => {
      // Tactical check: hide roads, labels, and points of interest
      const isModern = ['road', 'label', 'poi', 'transit', 'structure'].some(
        keyword => layer.id.toLowerCase().includes(keyword)
      );

      if (isModern) {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      }
    });
  });
},

  onViewStateChange: ({viewState: nextViewState}) => {
  viewState = nextViewState;
  deckgl.setProps({ viewState: viewState });

  // Use the coordinate of the CURRENT EVENT, not the camera
  const currentEvent = EVENTS[eventIndex];
  renderLayers(currentDay, { lon: currentEvent.lon, lat: currentEvent.lat });
}
});

  // UI Element logic
  const slider = document.getElementById('slider');
  const dateDisplay = document.getElementById('date-display');
  const nextBtn = document.getElementById('next-btn');
  const eventTitle = document.getElementById('event-title');
  const eventDesc = document.getElementById('event-desc');

  slider.addEventListener('input', (e) => {
    currentDay = parseFloat(e.target.value);
    dateDisplay.innerText = formatDate(currentDay);
    renderLayers(currentDay); 
  });

  nextBtn.addEventListener('click', () => {
  eventIndex = (eventIndex + 1) % EVENTS.length;
  const currentEvent = EVENTS[eventIndex];

  // UI Updates
  eventTitle.innerText = currentEvent.name;
  eventDesc.innerText = currentEvent.desc;
  dateDisplay.innerText = formatDate(currentEvent.day);
  currentDay = currentEvent.day;
  slider.value = currentDay;

  // Camera Flight
  deckgl.setProps({
    viewState: {
      ...viewState,
      longitude: currentEvent.lon,
      latitude: currentEvent.lat,
      zoom: currentEvent.zoom || 8,
      transitionDuration: 2000,
      transitionInterpolator: new FlyToInterpolator()
    }
  });

  // Render the dot exactly at the event's location
  renderLayers(currentDay, { lon: currentEvent.lon, lat: currentEvent.lat });
});

  // Perform initial render
  renderLayers(currentDay);