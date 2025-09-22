// wellbeingTour.js - Wellbeing Center Tour Management System

import {
  Cartesian3,
  HeightReference,
  VerticalOrigin,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  defined,
  Cartesian2,
  Color,
  LabelStyle
} from "cesium";
import { startBuildingOrbitSequence } from './camera.js';

// Wellbeing tour state
let wellbeingTourData = null;
let wellbeingTourEntities = [];
let isWellbeingTourVisible = false;
let wellbeingTourClickHandler = null;
let selectedWellbeingStopIndex = -1;

// Load wellbeing tour GeoJSON data
export async function loadWellbeingTourData() {
  try {
    console.log("Loading wellbeing tour GeoJSON data...");
    
    const response = await fetch('./data/Wellbeing_Center.geojson');
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const geoJsonData = await response.json();
    wellbeingTourData = processGeoJsonData(geoJsonData);
    
    console.log("Wellbeing tour GeoJSON data loaded successfully:", wellbeingTourData);
    return wellbeingTourData;
  } catch (error) {
    console.error("Error loading wellbeing tour GeoJSON:", error);
    showWellbeingTourError("Could not load Wellbeing Center data. Please check if the file exists at ./data/Wellbeing_Center.geojson");
    return null;
  }
}

// Process GeoJSON data into our internal format
function processGeoJsonData(geoJsonData) {
  const processedData = {
    tourName: "DCU Wellbeing Center Tour",
    description: "Health, wellness and support services for the DCU community",
    stops: []
  };

  if (geoJsonData.features && Array.isArray(geoJsonData.features)) {
    geoJsonData.features.forEach((feature, index) => {
      if (feature.geometry && feature.geometry.type === 'Point') {
        const coordinates = feature.geometry.coordinates;
        const properties = feature.properties || {};
        
        const category = getCategoryFromDescription(properties.Description, properties.Location);
        
        const stop = {
          id: properties.ID || index + 1,
          name: properties["Building Name"] || properties.name || `Wellbeing Stop ${index + 1}`,
          position: [coordinates[0], coordinates[1]],
          category: category,
          description: properties.Description || properties.description || "Wellbeing center location",
          color: getColorByCategory(category),
          location: properties.Location || "",
          room: properties.Location || "",
          buildingId: properties.ID,
          ...properties
        };
        
        processedData.stops.push(stop);
      }
    });
  }

  return processedData;
}

// Determine category from location field for wellbeing-specific services
function getCategoryFromLocation(location) {
  if (!location) return "General";
  
  const locationLower = location.toLowerCase();
  
  if (locationLower.includes("counselling") || locationLower.includes("counseling")) {
    return "Mental Health";
  } else if (locationLower.includes("medical") || locationLower.includes("health service")) {
    return "Medical";
  } else if (locationLower.includes("fitness") || locationLower.includes("gym") || locationLower.includes("exercise")) {
    return "Fitness";
  } else if (locationLower.includes("nutrition") || locationLower.includes("dietary")) {
    return "Nutrition";
  } else if (locationLower.includes("wellness") || locationLower.includes("wellbeing")) {
    return "Wellness";
  } else if (locationLower.includes("support") || locationLower.includes("help")) {
    return "Support";
  } else if (locationLower.includes("therapy") || locationLower.includes("treatment")) {
    return "Therapy";
  } else if (locationLower.includes("relaxation") || locationLower.includes("meditation")) {
    return "Relaxation";
  } else if (locationLower.includes("disability") || locationLower.includes("accessibility")) {
    return "Accessibility";
  } else {
    return "Health Services";
  }
}

// Get color based on category for wellbeing tour
function getColorByCategory(category) {
  const colors = {
    "Mental Health": "#27AE60",
    "Medical": "#E74C3C", 
    "Fitness": "#F39C12",
    "Nutrition": "#2ECC71",
    "Wellness": "#3498DB",
    "Support": "#9B59B6",
    "Therapy": "#1ABC9C",
    "Relaxation": "#16A085",
    "Accessibility": "#34495E",
    "Health Services": "#E67E22",
    "General": "#95A5A6"
  };
  
  return colors[category] || colors["General"];
}

// Create wellbeing tour icons on map
export function createWellbeingTourIcons(viewer) {
  console.log("createWellbeingTourIcons called, isVisible:", isWellbeingTourVisible);
  
  // Remove existing tour entities first
  if (wellbeingTourEntities.length > 0) {
    console.log("Removing existing", wellbeingTourEntities.length, "wellbeing tour entities");
    wellbeingTourEntities.forEach(entity => viewer.entities.remove(entity));
    wellbeingTourEntities = [];
  }

  if (!isWellbeingTourVisible || !wellbeingTourData || !wellbeingTourData.stops) {
    console.log("Wellbeing tour is hidden or no data available - not creating icons");
    return;
  }

  console.log("Creating icons for", wellbeingTourData.stops.length, "wellbeing tour stops");

  wellbeingTourData.stops.forEach((stop, index) => {
    const isSelected = selectedWellbeingStopIndex === index;
    const tourStopNumber = index + 1;
    
    // Create tour indicator overlay - appears above existing building icons
    const tourIndicator = viewer.entities.add({
      name: `Wellbeing Stop ${tourStopNumber}`,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 50), // Higher altitude than other tours
      billboard: {
        image: createWellbeingTourIndicatorIcon(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 70 : 60,
        height: isSelected ? 44 : 34,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
      label: {
        text: `${tourStopNumber}. ${stop.name}`,
        font: "14pt Arial Bold",
        fillColor: Color.LIGHTGREEN,
        outlineColor: Color.fromCssColorString("#27AE60"),
        outlineWidth: 3,
        style: LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cartesian2(0, -60),
        heightReference: HeightReference.CLAMP_TO_GROUND,
        show: isSelected,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    });
    
    // Create main wellbeing tour stop marker - heart/health style
    const mainMarker = viewer.entities.add({
      name: stop.name,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 35),
      billboard: {
        image: createWellbeingTourPin(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 54 : 44,
        height: isSelected ? 64 : 52,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      }
    });
    
    tourIndicator.wellbeingStopIndex = index;
    tourIndicator.wellbeingStopData = stop;
    mainMarker.wellbeingStopIndex = index;
    mainMarker.wellbeingStopData = stop;
    
    wellbeingTourEntities.push(tourIndicator);
    wellbeingTourEntities.push(mainMarker);
  });
  
  console.log(`Created ${wellbeingTourEntities.length / 2} wellbeing tour stops with indicators`);
}

// Create wellbeing tour indicator - appears above existing building icons
function createWellbeingTourIndicatorIcon(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 70 : 60;
  canvas.height = isSelected ? 44 : 34;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const width = canvas.width - 4;
  const height = canvas.height - 4;
  const radius = 10;
  
  // Draw rounded rectangle background
  ctx.beginPath();
  ctx.roundRect(2, 2, width, height, radius);
  ctx.fillStyle = '#ae277aff'; // Wellbeing indicator color (healthy green)
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#cc2e9fff' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Add "HEALTH" text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '8px' : '6px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HEALTH', centerX, 4);
  
  // Add tour stop number
  ctx.font = `bold ${isSelected ? '14px' : '12px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(tourNumber.toString(), centerX, canvas.height - 4);
  
  return canvas.toDataURL();
}

// Create wellbeing tour pin - heart/health style
function createWellbeingTourPin(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  const size = isSelected ? 54 : 44;
  canvas.width = size;
  canvas.height = size * 1.2;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const pinTop = size * 0.15;
  const pinRadius = size * 0.3;
  const pinBottom = pinTop + size * 0.7;
  
  // Draw pin shadow if selected
  if (isSelected) {
    ctx.beginPath();
    ctx.ellipse(centerX, canvas.height - 5, size * 0.25, size * 0.08, 0, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fill();
  }
  
  // Draw heart-shaped pin body for wellbeing
  drawHeartShape(ctx, centerX, pinTop + pinRadius * 0.7, pinRadius * 0.8, color);
  
  // Draw pin pointer
  ctx.beginPath();
  ctx.moveTo(centerX, pinBottom);
  ctx.lineTo(centerX - pinRadius * 0.3, pinTop + pinRadius * 1.3);
  ctx.lineTo(centerX + pinRadius * 0.3, pinTop + pinRadius * 1.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw pin border
  ctx.strokeStyle = isSelected ? '#cc2eb4ff' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Draw inner circle (white background)
  const innerRadius = pinRadius * 0.5;
  ctx.beginPath();
  ctx.arc(centerX, pinTop + pinRadius * 0.7, innerRadius, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  
  // Draw inner circle border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Draw tour number in center
  ctx.fillStyle = color;
  ctx.font = `bold ${isSelected ? '16px' : '14px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tourNumber.toString(), centerX, pinTop + pinRadius * 0.7);
  
  // Draw category emoji at bottom
  const emoji = getCategoryEmoji(category);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${isSelected ? '12px' : '10px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, centerX, pinBottom - 6);
  
  return canvas.toDataURL();
}

// Draw heart shape for wellbeing pins
function drawHeartShape(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-10, -5, -20, -2, -20, 10);
  ctx.bezierCurveTo(-20, 20, 0, 25, 0, 25);
  ctx.bezierCurveTo(0, 25, 20, 20, 20, 10);
  ctx.bezierCurveTo(20, -2, 10, -5, 0, 3);
  
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// Get emoji for wellbeing category based on your data
function getCategoryEmoji(category) {
  const emojis = {
    "Mental Health": "🧠",
    "Medical": "🏥", 
    "Fitness": "💪",
    "Nutrition": "🥗",
    "Wellness": "🌿",
    "Support": "🤝",
    "Therapy": "🛋️",
    "Relaxation": "🧘",
    "Accessibility": "♿",
    "Health Services": "❤️",
    "Counselling": "💬",
    "Mother's Room": "👶",
    "Student Support": "🎓",
    "Disability Support": "♿",
    "General": "❤️"
  };
  
  return emojis[category] || emojis["General"];
}

// Determine category from your specific data
function getCategoryFromDescription(description, location) {
  if (!description && !location) return "General";
  
  const desc = (description || "").toLowerCase();
  const loc = (location || "").toLowerCase();
  const combined = `${desc} ${loc}`.toLowerCase();
  
  if (combined.includes("mother")) {
    return "Mother's Room";
  } else if (combined.includes("counselling") || combined.includes("counseling")) {
    return "Counselling";
  } else if (combined.includes("student")) {
    return "Student Support";
  } else if (combined.includes("wellness") || combined.includes("wellbeing")) {
    return "Wellness";
  } else if (combined.includes("disability") || combined.includes("learning support")) {
    return "Disability Support";
  } else if (combined.includes("access service")) {
    return "Accessibility";
  } else if (combined.includes("su office")) {
    return "Student Support";
  } else {
    return "Health Services";
  }
}

// Update the processGeoJsonData function to use the correct categorization
function processGeoJsonDataUpdated(geoJsonData) {
  const processedData = {
    tourName: "DCU Wellbeing Center Tour",
    description: "Health, wellness and support services for the DCU community",
    stops: []
  };

  if (geoJsonData.features && Array.isArray(geoJsonData.features)) {
    geoJsonData.features.forEach((feature, index) => {
      if (feature.geometry && feature.geometry.type === 'Point') {
        const coordinates = feature.geometry.coordinates;
        const properties = feature.properties || {};
        
        const category = getCategoryFromDescription(properties.Description, properties.Location);
        
        const stop = {
          id: properties.ID || index + 1,
          name: properties["Building Name"] || properties.name || `Wellbeing Stop ${index + 1}`,
          position: [coordinates[0], coordinates[1]],
          category: category,
          description: properties.Description || properties.description || "Wellbeing center location",
          color: getColorByCategory(category),
          location: properties.Location || "",
          room: properties.Location || "",
          buildingId: properties.ID,
          ...properties
        };
        
        processedData.stops.push(stop);
      }
    });
  }

  return processedData;
}

// Setup wellbeing tour click handler
export function setupWellbeingTourClickHandler(viewer, showWellbeingTourInfo, updateInstructions) {
  if (wellbeingTourClickHandler) {
    wellbeingTourClickHandler.destroy();
  }

  wellbeingTourClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  wellbeingTourClickHandler.setInputAction(function(event) {
    if (!isWellbeingTourVisible) return;

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.wellbeingStopIndex)) {
      const clickedIndex = pickedObject.id.wellbeingStopIndex;
      const tourStop = pickedObject.id.wellbeingStopData;
      
      selectedWellbeingStopIndex = clickedIndex;
      showWellbeingTourInfo(tourStop);
      createWellbeingTourIcons(viewer);
      
      startBuildingOrbitSequence(viewer, tourStop);
      
      console.log(`Wellbeing Tour Stop Selected: "${tourStop.name}" (Stop ${tourStop.id})`);
      
      if (updateInstructions) updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return wellbeingTourClickHandler;
}

// Toggle wellbeing tour visibility
export function toggleWellbeingTourVisibility(viewer, updateInstructions) {
  isWellbeingTourVisible = !isWellbeingTourVisible;
  
  if (isWellbeingTourVisible) {
    console.log("Wellbeing tour is now VISIBLE");
    
    if (!wellbeingTourData) {
      loadWellbeingTourData().then(() => {
        if (wellbeingTourData) {
          createWellbeingTourIcons(viewer);
          showWellbeingTourToggleFeedback(true);
        }
      });
    } else {
      createWellbeingTourIcons(viewer);
      showWellbeingTourToggleFeedback(true);
    }
  } else {
    console.log("Wellbeing tour is now HIDDEN");
    selectedWellbeingStopIndex = -1;
    wellbeingTourEntities.forEach(entity => viewer.entities.remove(entity));
    wellbeingTourEntities = [];
    hideWellbeingTourInfo();
  }
  
  if (updateInstructions) updateInstructions();
  showWellbeingTourToggleFeedback(isWellbeingTourVisible);
}

// Show wellbeing tour toggle feedback
function showWellbeingTourToggleFeedback(isVisible) {
  const existingFeedback = document.getElementById('wellbeing-tour-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'wellbeing-tour-toggle-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 240px;
    right: 20px;
    background: ${isVisible ? 'rgba(39, 174, 96, 0.9)' : 'rgba(158, 158, 158, 0.9)'};
    color: white;
    padding: 12px 16px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: bold;
    z-index: 10000;
    transition: all 0.3s ease;
    transform: translateX(100%);
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span>${isVisible ? '❤️' : '❌'}</span>
      <span>Wellbeing Tour ${isVisible ? 'Visible' : 'Hidden'}</span>
    </div>
  `;
  
  document.body.appendChild(feedback);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 2000);
}

// Show wellbeing tour information in UI
export function showWellbeingTourInfo(tourStop) {
  let infoBox = document.getElementById('wellbeing-tour-info-box');
  if (!infoBox) {
    infoBox = createWellbeingTourInfoBox();
  }
  
  const detailsDiv = document.getElementById('wellbeing-tour-details');
  
  detailsDiv.innerHTML = `
    <div style="text-align: center; margin-bottom: 15px;">
      <div style="
        width: 70px;
        height: 70px;
        background: ${tourStop.color};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 28px;
        margin: 0 auto 10px auto;
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      ">${getCategoryEmoji(tourStop.category)}</div>
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">${tourStop.name}</div>
      <div style="font-size: 14px; opacity: 0.8;">${tourStop.room ? `Room: ${tourStop.room}` : tourStop.category}</div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Building ID:</span>
        <span>${tourStop.buildingId || tourStop.id}</span>
      </div>
      ${tourStop.room ? `
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Room:</span>
        <span>${tourStop.room}</span>
      </div>
      ` : ''}
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Service Type:</span>
        <span>${tourStop.category}</span>
      </div>
      <div style="margin-bottom: 10px;">
        <span style="font-weight: bold;">Service:</span>
        <div style="margin-top: 5px; font-size: 13px; line-height: 1.4;">
          ${tourStop.description}
        </div>
      </div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 10px; border-radius: 6px; font-size: 12px; opacity: 0.9;">
      Wellbeing Service: This is stop ${tourStop.id} on the DCU Wellbeing Center Tour. Health and wellness support for students and staff.
    </div>
  `;
  
  infoBox.style.display = 'block';
  console.log(`Wellbeing tour info displayed for: ${tourStop.name}`);
}

// Create wellbeing tour info box
function createWellbeingTourInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'wellbeing-tour-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 80vh;
    background: linear-gradient(135deg, #ae276fff 0%, #ae276fff 100%);
    border: 2px solid #fff;
    border-radius: 12px;
    padding: 20px;
    z-index: 99999;
    font-family: Arial, sans-serif;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
    color: white;
    display: none;
    overflow-y: auto;
  `;
  
  infoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold;">❤️ Wellbeing Center</h3>
      <button onclick="hideWellbeingTourInfo()" style="
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
      ">×</button>
    </div>
    
    <div id="wellbeing-tour-details">
      <!-- Wellbeing tour details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Hide wellbeing tour information
export function hideWellbeingTourInfo() {
  const infoBox = document.getElementById('wellbeing-tour-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  selectedWellbeingStopIndex = -1;
}

// Show error message
function showWellbeingTourError(message) {
  const existingError = document.getElementById('wellbeing-tour-error');
  if (existingError) {
    existingError.remove();
  }
  
  const error = document.createElement('div');
  error.id = 'wellbeing-tour-error';
  error.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: #E74C3C;
    color: white;
    padding: 15px 20px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: bold;
    z-index: 100000;
    max-width: 350px;
    box-shadow: 0 4px 15px rgba(207, 30, 128, 0.3);
  `;
  error.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 10px;">
      <span style="font-size: 18px;">❌</span>
      <div>
        <div style="margin-bottom: 5px;">Wellbeing Tour Error</div>
        <div style="font-size: 12px; opacity: 0.9;">${message}</div>
      </div>
    </div>
  `;
  
  document.body.appendChild(error);
  
  setTimeout(() => {
    if (error.parentNode) {
      error.remove();
    }
  }, 5000);
}

// Getters for state
export function getSelectedWellbeingStopIndex() {
  return selectedWellbeingStopIndex;
}

export function getIsWellbeingTourVisible() {
  return isWellbeingTourVisible;
}

// Cleanup function
export function cleanupWellbeingTour(viewer) {
  if (wellbeingTourClickHandler) {
    wellbeingTourClickHandler.destroy();
    wellbeingTourClickHandler = null;
  }
  
  wellbeingTourEntities.forEach(entity => viewer.entities.remove(entity));
  wellbeingTourEntities = [];
  
  hideWellbeingTourInfo();
}

// Main activation function for icon bar
export function activateWellbeingTour(viewer, updateInstructions) {
  console.log("Wellbeing Tour activated from icon bar!");
  
  if (!isWellbeingTourVisible) {
    toggleWellbeingTourVisibility(viewer, updateInstructions);
  } else {
    console.log("Wellbeing Tour already visible, refreshing icons");
    createWellbeingTourIcons(viewer);
  }
}

// Override the original processGeoJsonData function
window.processGeoJsonData = processGeoJsonDataUpdated;

// Make functions globally available for HTML onclick handlers
window.hideWellbeingTourInfo = hideWellbeingTourInfo;