// studentTour.js - Student Tour Management System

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

// Student tour state
let studentTourData = null;
let studentTourEntities = [];
let isStudentTourVisible = false;
let studentTourClickHandler = null;
let selectedTourStopIndex = -1;

// Load student tour GeoJSON data
export async function loadStudentTourData() {
  try {
    console.log("Loading student tour GeoJSON data...");
    
    const response = await fetch('./data/Student_Tour.geojson');
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const geoJsonData = await response.json();
    studentTourData = processGeoJsonData(geoJsonData);
    
    console.log("Student tour GeoJSON data loaded successfully:", studentTourData);
    return studentTourData;
  } catch (error) {
    console.error("Error loading student tour GeoJSON:", error);
    showStudentTourError("Could not load Student Tour data. Please check if the file exists at ./data/Student_Tour.geojson");
    return null;
  }
}

// Process GeoJSON data into our internal format
function processGeoJsonData(geoJsonData) {
  const processedData = {
    tourName: "DCU Student Tour",
    description: "Discover important locations for student life on campus",
    stops: []
  };

  if (geoJsonData.features && Array.isArray(geoJsonData.features)) {
    geoJsonData.features.forEach((feature, index) => {
      if (feature.geometry && feature.geometry.type === 'Point') {
        const coordinates = feature.geometry.coordinates;
        const properties = feature.properties || {};
        
        const stop = {
          id: properties.ID || index + 1,
          name: properties["Building Name"] || properties.name || `Tour Stop ${index + 1}`,
          position: [coordinates[0], coordinates[1]],
          category: getCategoryFromLocation(properties.Location),
          description: properties.Description || properties.description || "Student tour location",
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

// Determine category from location field
function getCategoryFromLocation(location) {
  if (!location) return "General";
  
  const locationLower = location.toLowerCase();
  
  if (locationLower.includes("restaurant") || locationLower.includes("starbucks")) {
    return "Dining";
  } else if (locationLower.includes("library")) {
    return "Study";
  } else if (locationLower.includes("sports") || locationLower.includes("gym")) {
    return "Sports";
  } else if (locationLower.includes("student") || locationLower.includes("the u")) {
    return "Social";
  } else if (locationLower.includes("health") || locationLower.includes("wellness")) {
    return "Services";
  } else if (locationLower.includes("park")) {
    return "Recreation";
  } else if (locationLower.includes("car park") || locationLower.includes("parking")) {
    return "Services";
  } else if (locationLower.includes("interfaith") || locationLower.includes("centre")) {
    return "Services";
  } else {
    return "Academic";
  }
}

// Get color based on category
function getColorByCategory(category) {
  const colors = {
    "Social": "#E74C3C",
    "Dining": "#F39C12", 
    "Study": "#3498DB",
    "Sports": "#27AE60",
    "Academic": "#9B59B6",
    "Services": "#34495E",
    "Recreation": "#16A085",
    "General": "#95A5A6"
  };
  
  return colors[category] || colors["General"];
}

// Create student tour icons on map - UPDATED with debug logging
export function createStudentTourIcons(viewer) {
  console.log("createStudentTourIcons called, isVisible:", isStudentTourVisible);
  
  // Remove existing tour entities first
  if (studentTourEntities.length > 0) {
    console.log("Removing existing", studentTourEntities.length, "tour entities");
    studentTourEntities.forEach(entity => viewer.entities.remove(entity));
    studentTourEntities = [];
  }

  if (!isStudentTourVisible || !studentTourData || !studentTourData.stops) {
    console.log("Student tour is hidden or no data available - not creating icons");
    return;
  }

  console.log("Creating icons for", studentTourData.stops.length, "tour stops");

  studentTourData.stops.forEach((stop, index) => {
    const isSelected = selectedTourStopIndex === index;
    const tourStopNumber = index + 1; // Sequential tour stop numbers (1, 2, 3, etc.)
    
    // Create tour indicator overlay - appears above existing building icons
    const tourIndicator = viewer.entities.add({
      name: `Tour Stop ${tourStopNumber}`,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 40), // Higher altitude
      billboard: {
        image: createTourIndicatorIcon(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 60 : 50,
        height: isSelected ? 40 : 30,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
      label: {
        text: `${tourStopNumber}. ${stop.name}`,
        font: "14pt Arial Bold",
        fillColor: Color.YELLOW,
        outlineColor: Color.fromCssColorString("#8B4513"),
        outlineWidth: 3,
        style: LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cartesian2(0, -50),
        heightReference: HeightReference.CLAMP_TO_GROUND,
        show: isSelected,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    });
    
    // Create main tour stop marker - pin style
    const mainMarker = viewer.entities.add({
      name: stop.name,
      position: Cartesian3.fromDegrees(stop.position[0], stop.position[1], 25),
      billboard: {
        image: createStudentTourPin(tourStopNumber, stop.color, isSelected, stop.category),
        width: isSelected ? 50 : 40,
        height: isSelected ? 60 : 48,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      }
    });
    
    tourIndicator.tourStopIndex = index;
    tourIndicator.tourStopData = stop;
    mainMarker.tourStopIndex = index;
    mainMarker.tourStopData = stop;
    
    studentTourEntities.push(tourIndicator);
    studentTourEntities.push(mainMarker);
  });
  
  console.log(`Created ${studentTourEntities.length / 2} student tour stops with indicators`);
}

// Create tour indicator - appears above existing building icons
function createTourIndicatorIcon(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 60 : 50;
  canvas.height = isSelected ? 40 : 30;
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
  ctx.fillStyle = '#FF6B35'; // Tour indicator color
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#FFD700' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Add "TOUR" text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '10px' : '8px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('TOUR', centerX, 4);
  
  // Add tour stop number
  ctx.font = `bold ${isSelected ? '14px' : '12px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(tourNumber.toString(), centerX, canvas.height - 4);
  
  return canvas.toDataURL();
}

// Create student tour pin - main marker
function createStudentTourPin(tourNumber, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  const size = isSelected ? 50 : 40;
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
  
  // Draw pin body (teardrop shape)
  ctx.beginPath();
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, 0, 2 * Math.PI);
  ctx.moveTo(centerX, pinBottom);
  ctx.lineTo(centerX - pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 0.3, Math.PI * 0.7);
  ctx.lineTo(centerX, pinBottom);
  ctx.lineTo(centerX + pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 1.3, Math.PI * 1.7);
  ctx.closePath();
  
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw pin border
  ctx.strokeStyle = isSelected ? '#FFD700' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Draw inner circle (white background)
  const innerRadius = pinRadius * 0.6;
  ctx.beginPath();
  ctx.arc(centerX, pinTop + pinRadius, innerRadius, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  
  // Draw inner circle border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Draw tour number in center (instead of emoji)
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

// Create student tour icon - Pin style like Google Maps
function createStudentTourIcon(stopId, color, isSelected, category) {
  const canvas = document.createElement('canvas');
  const size = isSelected ? 50 : 40;
  canvas.width = size;
  canvas.height = size * 1.2; // Taller for pin shape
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
  
  // Draw pin body (teardrop shape)
  ctx.beginPath();
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, 0, 2 * Math.PI);
  ctx.moveTo(centerX, pinBottom);
  ctx.lineTo(centerX - pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 0.3, Math.PI * 0.7);
  ctx.lineTo(centerX, pinBottom);
  ctx.lineTo(centerX + pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
  ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 1.3, Math.PI * 1.7);
  ctx.closePath();
  
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw pin border
  ctx.strokeStyle = isSelected ? '#FFD700' : '#FFFFFF';
  ctx.lineWidth = isSelected ? 3 : 2;
  ctx.stroke();
  
  // Draw inner circle (white background for icon)
  const innerRadius = pinRadius * 0.6;
  ctx.beginPath();
  ctx.arc(centerX, pinTop + pinRadius, innerRadius, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  
  // Draw inner circle border
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Draw category emoji in center
  const emoji = getCategoryEmoji(category);
  ctx.fillStyle = color;
  ctx.font = `${isSelected ? '18px' : '14px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, centerX, pinTop + pinRadius);
  
  // Draw stop ID at bottom of pin
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '10px' : '8px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stopId.toString(), centerX, pinBottom - 8);
  
  // Add selection glow effect
  if (isSelected) {
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Redraw pin outline for glow
    ctx.beginPath();
    ctx.arc(centerX, pinTop + pinRadius, pinRadius, 0, 2 * Math.PI);
    ctx.moveTo(centerX, pinBottom);
    ctx.lineTo(centerX - pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
    ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 0.3, Math.PI * 0.7);
    ctx.lineTo(centerX, pinBottom);
    ctx.lineTo(centerX + pinRadius * 0.7, pinTop + pinRadius + pinRadius * 0.7);
    ctx.arc(centerX, pinTop + pinRadius, pinRadius, Math.PI * 1.3, Math.PI * 1.7);
    ctx.closePath();
    
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Reset shadow
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }
  
  return canvas.toDataURL();
}

// Get emoji for category
function getCategoryEmoji(category) {
  const emojis = {
    "Social": "👥",
    "Dining": "🍽️", 
    "Study": "📚",
    "Sports": "⚽",
    "Academic": "🎓",
    "Services": "🏢",
    "Recreation": "🌳",
    "General": "📍"
  };
  
  return emojis[category] || emojis["General"];
}

// Setup student tour click handler
export function setupStudentTourClickHandler(viewer, showStudentTourInfo, updateInstructions) {
  if (studentTourClickHandler) {
    studentTourClickHandler.destroy();
  }

  studentTourClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  studentTourClickHandler.setInputAction(function(event) {
    if (!isStudentTourVisible) return;

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.tourStopIndex)) {
      const clickedIndex = pickedObject.id.tourStopIndex;
      const tourStop = pickedObject.id.tourStopData;
      
      selectedTourStopIndex = clickedIndex;
      showStudentTourInfo(tourStop);
      createStudentTourIcons(viewer);
      
      startBuildingOrbitSequence(viewer, tourStop);
      
      console.log(`Tour Stop Selected: "${tourStop.name}" (Stop ${tourStop.id})`);
      
      if (updateInstructions) updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return studentTourClickHandler;
}

// Toggle student tour visibility
export function toggleStudentTourVisibility(viewer, updateInstructions) {
  isStudentTourVisible = !isStudentTourVisible;
  
  if (isStudentTourVisible) {
    console.log("Student tour is now VISIBLE");
    
    if (!studentTourData) {
      loadStudentTourData().then(() => {
        if (studentTourData) {
          createStudentTourIcons(viewer);
          showStudentTourToggleFeedback(true);
        }
      });
    } else {
      createStudentTourIcons(viewer);
      showStudentTourToggleFeedback(true);
    }
  } else {
    console.log("Student tour is now HIDDEN");
    selectedTourStopIndex = -1;
    studentTourEntities.forEach(entity => viewer.entities.remove(entity));
    studentTourEntities = [];
    hideStudentTourInfo();
  }
  
  if (updateInstructions) updateInstructions();
  showStudentTourToggleFeedback(isStudentTourVisible);
}

// Show student tour toggle feedback
function showStudentTourToggleFeedback(isVisible) {
  const existingFeedback = document.getElementById('student-tour-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'student-tour-toggle-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 160px;
    right: 20px;
    background: ${isVisible ? 'rgba(231, 76, 60, 0.9)' : 'rgba(158, 158, 158, 0.9)'};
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
      <span>${isVisible ? '🎓' : '❌'}</span>
      <span>Student Tour ${isVisible ? 'Visible' : 'Hidden'}</span>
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

// Show student tour information in UI
export function showStudentTourInfo(tourStop) {
  let infoBox = document.getElementById('student-tour-info-box');
  if (!infoBox) {
    infoBox = createStudentTourInfoBox();
  }
  
  const detailsDiv = document.getElementById('student-tour-details');
  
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
      <div style="font-size: 14px; opacity: 0.8;">${tourStop.location || tourStop.category}</div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Building ID:</span>
        <span>${tourStop.buildingId || tourStop.id}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">Category:</span>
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
      Tip: This is stop ${tourStop.id} on the DCU Student Tour. Click other tour markers to explore more locations!
    </div>
  `;
  
  infoBox.style.display = 'block';
  console.log(`Student tour info displayed for: ${tourStop.name}`);
}

// Create student tour info box
function createStudentTourInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'student-tour-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 80vh;
    background: linear-gradient(135deg, #E74C3C 0%, #C0392B 100%);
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
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold;">Student Tour</h3>
      <button onclick="hideStudentTourInfo()" style="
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
    
    <div id="student-tour-details">
      <!-- Student tour details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Hide student tour information
export function hideStudentTourInfo() {
  const infoBox = document.getElementById('student-tour-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  selectedTourStopIndex = -1;
}

// Show error message
function showStudentTourError(message) {
  const existingError = document.getElementById('student-tour-error');
  if (existingError) {
    existingError.remove();
  }
  
  const error = document.createElement('div');
  error.id = 'student-tour-error';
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
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
  `;
  error.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 10px;">
      <span style="font-size: 18px;">❌</span>
      <div>
        <div style="margin-bottom: 5px;">Student Tour Error</div>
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
export function getSelectedTourStopIndex() {
  return selectedTourStopIndex;
}

export function getIsStudentTourVisible() {
  return isStudentTourVisible;
}

// Cleanup function
export function cleanupStudentTour(viewer) {
  if (studentTourClickHandler) {
    studentTourClickHandler.destroy();
    studentTourClickHandler = null;
  }
  
  studentTourEntities.forEach(entity => viewer.entities.remove(entity));
  studentTourEntities = [];
  
  hideStudentTourInfo();
}

// Main activation function for icon bar - EXPORTED
export function activateStudentTour(viewer, updateInstructions) {
  console.log("Student Tour activated from icon bar!");
  
  if (!isStudentTourVisible) {
    toggleStudentTourVisibility(viewer, updateInstructions);
  } else {
    console.log("Student Tour already visible, refreshing icons");
    createStudentTourIcons(viewer);
  }
}

// Make functions globally available for HTML onclick handlers
window.hideStudentTourInfo = hideStudentTourInfo;