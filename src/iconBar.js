// iconBar.js - Modern Circular Bottom Icon Bar with Student and Staff Tours

let iconBarVisible = true;

// Create bottom icon bar with modern circular design - UPDATED WITH STAFF TOUR
export function createBottomIconBar() {
  const iconBar = document.createElement('div');
  iconBar.id = 'bottom-icon-bar';
  
  iconBar.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.05);
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 40px;
    padding: 8px 16px;
    z-index: 99999;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    gap: 6px;
    transition: all 0.3s ease;
  `;

  // UPDATED functionalities array - Wellbeing Center ADDED
  const functionalities = [
    { icon: '🗺️', name: 'Route Planner', key: 'M' },
    { icon: '🏢', name: 'Room Finder', key: 'F' },
    { icon: '🔍', name: 'Search', key: 'S' },
    { icon: '🛰️', name: 'Campus Overview', key: 'O' },
    { icon: '🚌', name: 'Bus Stops', key: 'T' },
    { icon: '🚗', name: 'Car Parks', key: 'P' },
    { icon: '🌍', name: 'Orbit', key: 'Q' },
    { icon: '📚', name: 'History Hound', key: 'H' },
    { icon: '🎓', name: 'Student Tour', key: 'U' },
    { icon: '💼', name: 'Staff Tour', key: 'K' },
    { icon: '❤️', name: 'Wellbeing Center', key: 'W' }, // NEW: Wellbeing Center button added
    { icon: '🗺️', name: 'Boundary', key: 'Z' },
    { icon: '🍽️', name: 'Restaurant', key: 'E' },
    { icon: '🏠', name: 'Reset', key: 'R' }
  ];

  console.log("Creating icon bar with Student and Staff Tours added");

  // Create each circular icon
  functionalities.forEach((func, index) => {
    const iconContainer = document.createElement('div');
    iconContainer.className = 'function-icon';
    iconContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      border: 1px solid rgba(255, 255, 255, 0.2);
      position: relative;
      margin: 0 2px;
      backdrop-filter: blur(10px);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    `;

    // Create icon element
    const iconElement = document.createElement('div');
    iconElement.style.cssText = `
      font-size: 20px;
      line-height: 1;
      margin-bottom: 2px;
      filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3));
    `;
    iconElement.textContent = func.icon;

    // Create label
    const label = document.createElement('div');
    label.style.cssText = `
      color: white;
      font-size: 7px;
      font-weight: 600;
      text-align: center;
      line-height: 1;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      opacity: 0.9;
      max-width: 50px;
      word-wrap: break-word;
    `;
    label.textContent = func.name;

    // Create keyboard hint
    const keyHint = document.createElement('div');
    keyHint.style.cssText = `
      position: absolute;
      bottom: -22px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-family: 'Consolas', monospace;
      opacity: 0;
      transition: opacity 0.3s ease;
      pointer-events: none;
      white-space: nowrap;
      z-index: 1000;
    `;
    keyHint.textContent = func.key;

    // Add hover effects with orange border
    iconContainer.addEventListener('mouseenter', () => {
      iconContainer.style.background = 'rgba(255, 255, 255, 0.25)';
      iconContainer.style.transform = 'translateY(-3px) scale(1.05)';
      iconContainer.style.border = '1px solid orange';
      iconContainer.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.25)';
      keyHint.style.opacity = '1';
    });

    iconContainer.addEventListener('mouseleave', () => {
      iconContainer.style.background = 'rgba(255, 255, 255, 0.15)';
      iconContainer.style.transform = 'translateY(0px) scale(1)';
      iconContainer.style.border = '1px solid rgba(255, 255, 255, 0.2)';
      iconContainer.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)';
      keyHint.style.opacity = '0';
    });

    // Add click functionality
    iconContainer.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      console.log(`${func.name} clicked (${func.key} key)`);
      
      // Visual click feedback with orange border
      iconContainer.style.background = 'rgba(255, 255, 255, 0.4)';
      iconContainer.style.transform = 'translateY(-1px) scale(0.95)';
      iconContainer.style.border = '1px solid orange';
      
      // Call the function directly
      handleIconClick(func.name, func.key);
      
      // Reset visual state
      setTimeout(() => {
        iconContainer.style.background = 'rgba(255, 255, 255, 0.15)';
        iconContainer.style.transform = 'translateY(0px) scale(1)';
        iconContainer.style.border = '1px solid rgba(255, 255, 255, 0.2)';
      }, 150);
    });

    // Assemble the icon
    iconContainer.appendChild(iconElement);
    iconContainer.appendChild(label);
    iconContainer.appendChild(keyHint);

    // Add to the main icon bar
    iconBar.appendChild(iconContainer);
    
    console.log(`Created clickable icon: ${func.name} (${func.key})`);
  });

  document.body.appendChild(iconBar);
  console.log("Icon bar created with Student and Staff Tours added");
  return iconBar;
}

// Handle icon click functionality - UPDATED with Staff Tour
function handleIconClick(functionName, key) {
  console.log(`Executing: ${functionName} (${key} key)`);
  
  try {
    switch(key) {
      case 'M':
        console.log("Calling toggleBuildingFinder...");
        if (window.toggleBuildingFinder) {
          window.toggleBuildingFinder();
          console.log("Route Planner toggled");
        } else {
          console.error("toggleBuildingFinder not found");
        }
        break;
        
      case 'F':
        console.log("Calling toggleRoomFinder...");
        if (window.toggleRoomFinder) {
          window.toggleRoomFinder();
          console.log("Room Finder toggled");
        } else {
          console.error("toggleRoomFinder not found");
        }
        break;
        
      case 'S':
        console.log("Calling toggleSearchBar...");
        if (window.toggleSearchBar) {
          window.toggleSearchBar();
          console.log("Search toggled");
        } else {
          console.error("toggleSearchBar not found");
        }
        break;
        
      case 'O':
        console.log("Calling createCampusOverview...");
        if (window.createCampusOverview) {
          window.createCampusOverview();
          console.log("Campus Overview activated");
        } else {
          console.error("createCampusOverview not found");
        }
        break;
        
      case 'T':
        console.log("Calling toggleBusStopsVisibility...");
        if (window.toggleBusStopsVisibility && window.viewer) {
          window.toggleBusStopsVisibility(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Bus Stops toggled");
        } else {
          console.error("toggleBusStopsVisibility or viewer not found");
        }
        break;
        
      case 'P':
        console.log("Calling toggleCarParksVisibility...");
        if (window.toggleCarParksVisibility && window.viewer) {
          window.toggleCarParksVisibility(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Car Parks toggled");
        } else {
          console.error("toggleCarParksVisibility or viewer not found");
        }
        break;
        
      case 'Q':
        console.log("Calling toggleDCUOrbit...");
        if (window.toggleDCUOrbit && window.viewer) {
          window.toggleDCUOrbit(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Orbit toggled");
        } else {
          console.error("toggleDCUOrbit or viewer not found");
        }
        break;
        
      case 'H':
        console.log("Calling createHistoryHoundTour...");
        if (window.createHistoryHoundTour && window.viewer) {
          window.createHistoryHoundTour(window.viewer);
          console.log("History Hound tour activated");
        } else {
          console.error("createHistoryHoundTour or viewer not found");
        }
        break;
        
      case 'U':
        console.log("Calling activateStudentTour...");
        // Student Tour functionality
        if (window.activateStudentTour && window.viewer) {
          window.activateStudentTour(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Student Tour activated!");
        } else {
          console.error("activateStudentTour or viewer not found");
        }
        break;
        
      case 'K':
        console.log("Calling activateStaffTour...");
        // NEW: Staff Tour functionality
        if (window.activateStaffTour && window.viewer) {
          window.activateStaffTour(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Staff Tour activated - NEW FEATURE!");
        } else {
          console.error("activateStaffTour or viewer not found");
        }
        break;
        
      case 'W':
        console.log("Calling activateWellbeingTour...");
        // NEW: Wellbeing Center Tour functionality
        if (window.activateWellbeingTour && window.viewer) {
          window.activateWellbeingTour(window.viewer, () => {
            if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
              window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
            }
          });
          console.log("Wellbeing Center Tour activated - NEW FEATURE!");
        } else {
          console.error("activateWellbeingTour or viewer not found");
        }
        break;
        
      case 'Z':
        console.log("Calling toggleCampusBoundary directly...");
        if (window.toggleCampusBoundary) {
          window.toggleCampusBoundary();
          console.log("Boundary toggled directly");
        } else {
          console.error("toggleCampusBoundary function not found");
        }
        break;
        
      case 'E':
        console.log("Calling restaurant functionality directly...");
        if (window.showRestaurantFromIconBar) {
          window.showRestaurantFromIconBar();
          console.log("Restaurant activated directly");
        } else {
          console.error("showRestaurantFromIconBar function not found");
        }
        break;
        
      case 'R':
        console.log("Calling setStokesCamera...");
        if (window.setStokesCamera && window.viewer) {
          window.setStokesCamera(window.viewer);
          if (window.updateInstructions && window.getIsEditingBuildings && window.getSelectedBuildingIndex) {
            window.updateInstructions(window.getIsEditingBuildings(), false, window.getSelectedBuildingIndex());
          }
          console.log("Camera reset");
        } else {
          console.error("setStokesCamera or viewer not found");
        }
        break;
        
      default:
        console.error(`Unknown function key: ${key}`);
    }
  } catch (error) {
    console.error(`Error executing ${functionName}:`, error);
  }
}

// Toggle icon bar visibility
export function toggleIconBar() {
  const iconBar = document.getElementById('bottom-icon-bar');
  if (iconBar) {
    iconBarVisible = !iconBarVisible;
    iconBar.style.display = iconBarVisible ? 'flex' : 'none';
  }
}

// Show temporary icon highlight when key is pressed
export function highlightIcon(key) {
  const iconBar = document.getElementById('bottom-icon-bar');
  if (!iconBar) return;

  const icons = iconBar.querySelectorAll('.function-icon');
  icons.forEach(icon => {
    const keyDisplay = icon.querySelector('div:last-child').textContent;
    if (keyDisplay && keyDisplay.includes(key.toUpperCase())) {
      // Highlight effect for circular icons with orange border
      icon.style.background = 'rgba(255, 255, 255, 0.4)';
      icon.style.transform = 'translateY(-3px) scale(1.1)';
      icon.style.border = '1px solid orange';
      icon.style.boxShadow = '0 8px 20px rgba(255, 165, 0, 0.3)';
      
      // Remove highlight after duration
      setTimeout(() => {
        if (!icon.matches(':hover')) {
          icon.style.background = 'rgba(255, 255, 255, 0.15)';
          icon.style.border = '1px solid rgba(255, 255, 255, 0.2)';
          icon.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.05)';
        }
        icon.style.transform = 'translateY(0px) scale(1)';
      }, 200);
    }
  });
}