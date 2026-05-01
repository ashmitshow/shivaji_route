const { DeckGL, TripsLayer, TerrainLayer, ScatterplotLayer, FlyToInterpolator } = deck;

  const ESCAPE_DATA = [{
    path: [
      [78.0081, 27.1767, 0],   
      [77.6737, 27.4924, 2],   
      [79.4181, 25.4484, 15],  
      [73.4091, 18.2348, 30]   
    ]
  }];

  const EVENTS = [
    { name: "Escape from Agra", lon: 78.0081, lat: 27.1767, day: 0, desc: "Sweets baskets departure" },
    { name: "Mathura Reach", lon: 77.6737, lat: 27.4924, day: 2, desc: "Disguised as Sanyasis" },
    { name: "Crossing Vindhyas", lon: 79.4181, lat: 25.4484, day: 15, desc: "Tactical bypass of Mughal outposts" },
    { name: "Return to Raigad", lon: 73.4091, lat: 18.2348, day: 30, desc: "Coronation territory reached" }
  ];

  const START_DATE = new Date('1666-08-17');
  
  // Initialize state variables correctly
  let currentDay = 0; 
  let eventIndex = 0;
  let viewState = {
    longitude: 78.0081,
    latitude: 27.1767,
    zoom: 5,
    pitch: 45,
    bearing: 0
  };

  function formatDate(daysToAdd) {
    const d = new Date(START_DATE);
    d.setDate(d.getDate() + daysToAdd);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Define renderLayers FIRST so deckgl can call it
  const renderLayers = (time, currentCoords) => {
    const coords = currentCoords || { lon: viewState.longitude, lat: viewState.latitude };

    const layers = [
      new TerrainLayer({
        id: 'terrain',
        elevationData: 'https://demotiles.maplibre.org/terrain-tiles/{z}/{x}/{y}.png',
        elevationDecoder: { rScaler: 6553.6, gScaler: 25.6, bScaler: 0.1, offset: -10000 },
        operation: 'terrain+mesh'
      }),
      new TripsLayer({
        id: 'trips',
        data: ESCAPE_DATA,
        getPath: d => d.path.map(p => [p[0], p[1]]),
        getTimestamps: d => d.path.map(p => p[2]),
        getColor: [255, 153, 51],
        opacity: 1,
        widthMinPixels: 8,
        trailLength: 5,
        currentTime: time
      }),
      new ScatterplotLayer({
        id: 'pointer',
        data: [coords], 
        getPosition: d => [d.lon, d.lat],
        getFillColor: [255, 153, 51, 150],
        getRadius: 100,
        radiusMinPixels: 15,
        stroked: true,
        getLineColor: [0, 229, 255], 
        lineWidthMinPixels: 2
      })
    ];
    deckgl.setProps({ layers });
  };

  const deckgl = new DeckGL({
  container: 'container',
  viewState: viewState, 
  controller: true,
  mapStyle: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  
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
      zoom: 7,
      transitionDuration: 2000,
      transitionInterpolator: new FlyToInterpolator()
    }
  });

  // Render the dot exactly at the event's location
  renderLayers(currentDay, { lon: currentEvent.lon, lat: currentEvent.lat });
});

  // Perform initial render
  renderLayers(currentDay);