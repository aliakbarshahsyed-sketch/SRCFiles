// staffTour.js - Staff Tour Management System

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

// Staff tour state
let staffTourData = null;
let staffTourEntities = [];
let isStaffTourVisible = false;
let staffTourClickHandler = null;
let selectedStaffStopIndex = -1;

// Load staff tour GeoJSON data
export async function loadStaffTourData() {
  try {
    console.log("Loading staff tour GeoJSON data...");
    
    const response = await fetch('./data/Staff_Tour.geojson');
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const geoJsonData = await response.json();
    staffTourData = processGeoJsonData(geoJsonData);
    
    console.log("Staff tour GeoJSON data loaded successfully:", staffTourData);
    return staffTourData;
  } catch (error) {
    console.error("Error loading staff tour GeoJSON:", error);
    showStaffTourError("Could not load Staff Tour data. Please check if the file exists at ./data/Staff_Tour.geojson");
    return null;
  }
}

// Process GeoJSON data into our internal format
function processGeoJsonData(geoJsonData) {
  const processedData = {
    tourName: "DCU Staff Tour",
    description: "Essential locations and services for DCU staff members",
    stops: []
  };

  if (geoJsonData.features && Array.isArray(geoJsonData.features)) {
    geoJsonData.features.forEach((feature, index) => {
      if (feature.geometry && feature.geometry.type === 'Point') {
        const coordinates = feature.geometry.coordinates;
        const properties = feature.properties || {};
        
        const stop = {
          id: properties.ID || index + 1,
          name: properties["Building Name"] || properties.name || `Staff Stop ${index + 1}`,
          position: [coordinates[0], coordinates[1]],
          category: getCategoryFromLocation(properties.Location),
          description: properties.Description || properties.description || "Staff tour location",
          color: getColorByCategory(getCategoryFromLocation(properties.Location)),
          location: properties.Location || "",
          buildingId: properties.ID,
          ...properties
        };
        
        processedData.stops.push(stop);
      }
    });
  }

  return processedData;
}

// Determine category from location field for staff-specific services
function getCategoryFromLocation(location) {
  if (!location) return "General";
  
  const locationLower = location.toLowerCase();
  
  if (locationLower.includes("reception") || locationLower.includes("main reception")) {
    return "Reception";
  } else if (locationLower.includes("dcu people") || locationLower.includes("hr")) {
    return "HR";
  } else if (locationLower.includes("library")) {
    return "Resources";
  } else if (locationLower.includes("it helpdesk") || locationLower.includes("digital technology")) {
    return "IT";
  } else if (locationLower.includes("pharmacy")) {
    return "Health";
  } else if (locationLower.includes("restaurant") || locationLower.includes("1838")) {
    return "Dining";
  } else if (locationLower.includes("car park") || locationLower.includes("parking")) {
    return "Parking";
  } else if (locationLower.includes("helix")) {
    return "Events";
  } else if (locationLower.includes("park") || locationLower.includes("albert college park")) {
    return "Recreation";
  } else {
    return "Services";
  }
}

// Get color based on category for staff tour
function getColorByCategory(category) {
  const colors = {
    "Reception": "#3498DB",
    "HR": "#E74C3C", 
    "Resources": "#9B59B6",
    "IT": "#2ECC71",
    "Health": "#F39C12",
    "Dining": "#E67E22",
    "Parking": "#34495E",
    "Events": "#8E44AD",
    "Recreation": "#16A085",
    "Services": "#95A5A6",
    "General": "#7F8C8D"
  };
  
  return colors[category] || colors["General"];
}

// Create staff tour icons on map
export function createStaffTourIcons(viewer) {
  console.log("createStaffTourIcons called, isVisible:", isStaffTourVisible);
  
  // Remove existing tour entities first
  if (staffTourEntities.length > 0) {
    console.log("Removing existing", staffTourEntities.length, "staff tour entities");
    staffTourEntities.forEach(entity => viewer.entities.remove(entity));
    staffTourEntities = [];
  }

  if (!isStaffTourVisible || !staffTourData || !staffTourData.stops) {
    console.log("Staff tour is hidden or no data available - not creating icons");
    return;
  }

  console.log("Creating icons for", staffTourData.stops.length, "staff tour stops");

  staffTourData.stops.forEach((stop, index) => {
    const isSelected = selectedStaffStopIndex === index;
    const tourStopNumber = index + 1;
    
    // Create tour indicator overlay - appears above existing building icons
    const tourIndicator = viewer.entities.add({
      name: `Staff Stop ${tourStopNumber}`,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 45), // Higher altitude than student tour
      billboard: {
        image: createStaffTourIndicatorIcon(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 65 : 55,
        height: isSelected ? 42 : 32,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
      label: {
        text: `${tourStopNumber}. ${stop.name}`,
        font: "14pt Arial Bold",
        fillColor: Color.LIGHTBLUE,
        outlineColor: Color.fromCssColorString("#2C3E50"),
        outlineWidth: 3,
        style: LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cartesian2(0, -55),
        heightReference: HeightReference.CLAMP_TO_GROUND,
        show: isSelected,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    });
    
    // Create main staff tour stop marker - briefcase style
    const mainMarker = viewer.entities.add({
      name: stop.name,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 30),
      billboard: {
        image: createStaffTourPin(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 52 : 42,
        height: isSelected ? 62 : 50,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      }
    });
    
    tourIndicator.staffStopIndex = index;
    tourIndicator.staffStopData = stop;
    mainMarker.staffStopIndex = index;
    mainMarker.staffStopData = stop;
    
    staffTourEntities.push(tourIndicator);
    staffTourEntities.push(mainMarker);
  });
  
  console.log(`Created ${staffTourEntities.length / 2} staff tour stops with indicators`);
}

// Create staff tour indicator - appears above existing building icons
function createStaffTourIndicatorIcon(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 65 : 55;
  canvas.height = isSelected ? 42 : 32;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const width = canvas.width - 4;
  const height = canvas.height - 4;
  const radius = 8;
  
  // Draw rounded rectangle background
  ctx.beginPath();
  ctx.roundRect(2, 2, width, height, radius);
  ctx.fillStyle = '#2C3E50'; // Staff indicator color (professional blue-gray)
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#3498DB' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Add "STAFF" text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '9px' : '7px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('STAFF', centerX, 4);
  
  // Add tour stop number
  ctx.font = `bold ${isSelected ? '14px' : '12px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(tourNumber.toString(), centerX, canvas.height - 4);
  
  return canvas.toDataURL();
}

// Create staff tour pin - briefcase/professional style
function createStaffTourPin(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  const size = isSelected ? 52 : 42;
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
  
  // Draw pin body (professional square shape instead of teardrop)
  ctx.beginPath();
  ctx.roundRect(centerX - pinRadius, pinTop, pinRadius * 2, pinRadius * 2, 5);
  ctx.moveTo(centerX, pinBottom);
  ctx.lineTo(centerX - pinRadius * 0.4, pinTop + pinRadius * 2);
  ctx.lineTo(centerX + pinRadius * 0.4, pinTop + pinRadius * 2);
  ctx.closePath();
  
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw pin border
  ctx.strokeStyle = isSelected ? '#3498DB' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Draw inner square (white background)
  const innerSize = pinRadius * 1.2;
  ctx.beginPath();
  ctx.roundRect(centerX - innerSize/2, pinTop + pinRadius - innerSize/2, innerSize, innerSize, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  
  // Draw inner border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Draw tour number in center
  ctx.fillStyle = color;
  ctx.font = `bold ${isSelected ? '16px' : '14px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tourNumber.toString(), centerX, pinTop + pinRadius);
  
  // Draw category emoji at bottom
  const emoji = getCategoryEmoji(category);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${isSelected ? '12px' : '10px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, centerX, pinBottom - 6);
  
  return canvas.toDataURL();
}

// Get emoji for staff category
function getCategoryEmoji(category) {
  const emojis = {
    "Reception": "📞",
    "HR": "👥", 
    "Resources": "📚",
    "IT": "💻",
    "Health": "🏥",
    "Dining": "🍽️",
    "Parking": "🚗",
    "Events": "🎭",
    "Recreation": "🌳",
    "Services": "🏢",
    "General": "ℹ️"
  };
  
  return emojis[category] || emojis["General"];
}

// Setup staff tour click handler
export function setupStaffTourClickHandler(viewer, showStaffTourInfo, updateInstructions) {
  if (staffTourClickHandler) {
    staffTourClickHandler.destroy();
  }

  staffTourClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  staffTourClickHandler.setInputAction(function(event) {
    if (!isStaffTourVisible) return;

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.staffStopIndex)) {
      const clickedIndex = pickedObject.id.staffStopIndex;
      const tourStop = pickedObject.id.staffStopData;
      
      selectedStaffStopIndex = clickedIndex;
      showStaffTourInfo(tourStop);
      createStaffTourIcons(viewer);
      
      startBuildingOrbitSequence(viewer, tourStop);
      
      console.log(`Staff Tour Stop Selected: "${tourStop.name}" (Stop ${tourStop.id})`);
      
      if (updateInstructions) updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return staffTourClickHandler;
}

// Toggle staff tour visibility
export function toggleStaffTourVisibility(viewer, updateInstructions) {
  isStaffTourVisible = !isStaffTourVisible;
  
  if (isStaffTourVisible) {
    console.log("Staff tour is now VISIBLE");
    
    if (!staffTourData) {
      loadStaffTourData().then(() => {
        if (staffTourData) {
          createStaffTourIcons(viewer);
          showStaffTourToggleFeedback(true);
        }
      });
    } else {
      createStaffTourIcons(viewer);
      showStaffTourToggleFeedback(true);
    }
  } else {
    console.log("Staff tour is now HIDDEN");
    selectedStaffStopIndex = -1;
    staffTourEntities.forEach(entity => viewer.entities.remove(entity));
    staffTourEntities = [];
    hideStaffTourInfo();
  }
  
  if (updateInstructions) updateInstructions();
  showStaffTourToggleFeedback(isStaffTourVisible);
}

// Show staff tour toggle feedback
function showStaffTourToggleFeedback(isVisible) {
  const existingFeedback = document.getElementById('staff-tour-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'staff-tour-toggle-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 200px;
    right: 20px;
    background: ${isVisible ? 'rgba(44, 62, 80, 0.9)' : 'rgba(158, 158, 158, 0.9)'};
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
      <span>${isVisible ? '💼' : '❌'}</span>
      <span>Staff Tour ${isVisible ? 'Visible' : 'Hidden'}</span>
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

// Show staff tour information in UI
export function showStaffTourInfo(tourStop) {
  let infoBox = document.getElementById('staff-tour-info-box');
  if (!infoBox) {
    infoBox = createStaffTourInfoBox();
  }
  
  const detailsDiv = document.getElementById('staff-tour-details');
  
  detailsDiv.innerHTML = `
    <div style="text-align: center; margin-bottom: 15px;">
      <div style="
        width: 70px;
        height: 70px;
        background: ${tourStop.color};
        border-radius: 12px;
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
      <div style="font-size: 14px; opacity: 0.8;">${tourStop.location || tourStop.category}</div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Building ID:</span>
        <span>${tourStop.buildingId || tourStop.id}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Service Type:</span>
        <span>${tourStop.category}</span>
      </div>
      <div style="margin-bottom: 10px;">
        <span style="font-weight: bold;">Description:</span>
        <div style="margin-top: 5px; font-size: 13px; line-height: 1.4;">
          ${tourStop.description}
        </div>
      </div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 10px; border-radius: 6px; font-size: 12px; opacity: 0.9;">
      Staff Service: This is stop ${tourStop.id} on the DCU Staff Tour. Essential services and locations for DCU staff members.
    </div>
  `;
  
  infoBox.style.display = 'block';
  console.log(`Staff tour info displayed for: ${tourStop.name}`);
}

// Create staff tour info box
function createStaffTourInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'staff-tour-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 80vh;
    background: linear-gradient(135deg, #2C3E50 0%, #34495E 100%);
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
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold;">💼 Staff Tour</h3>
      <button onclick="hideStaffTourInfo()" style="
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
    
    <div id="staff-tour-details">
      <!-- Staff tour details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Hide staff tour information
export function hideStaffTourInfo() {
  const infoBox = document.getElementById('staff-tour-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  selectedStaffStopIndex = -1;
}

// Show error message
function showStaffTourError(message) {
  const existingError = document.getElementById('staff-tour-error');
  if (existingError) {
    existingError.remove();
  }
  
  const error = document.createElement('div');
  error.id = 'staff-tour-error';
  error.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: #2C3E50;
    color: white;
    padding: 15px 20px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: bold;
    z-index: 100000;
    max-width: 350px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
  `;
  error.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 10px;">
      <span style="font-size: 18px;">❌</span>
      <div>
        <div style="margin-bottom: 5px;">Staff Tour Error</div>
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
export function getSelectedStaffStopIndex() {
  return selectedStaffStopIndex;
}

export function getIsStaffTourVisible() {
  return isStaffTourVisible;
}

// Cleanup function
export function cleanupStaffTour(viewer) {
  if (staffTourClickHandler) {
    staffTourClickHandler.destroy();
    staffTourClickHandler = null;
  }
  
  staffTourEntities.forEach(entity => viewer.entities.remove(entity));
  staffTourEntities = [];
  
  hideStaffTourInfo();
}

// Main activation function for icon bar
export function activateStaffTour(viewer, updateInstructions) {
  console.log("Staff Tour activated from icon bar!");
  
  if (!isStaffTourVisible) {
    toggleStaffTourVisibility(viewer, updateInstructions);
  } else {
    console.log("Staff Tour already visible, refreshing icons");
    createStaffTourIcons(viewer);
  }
}

// Make functions globally available for HTML onclick handlers
window.hideStaffTourInfo = hideStaffTourInfo;