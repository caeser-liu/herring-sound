# Herring Sound / Last Post

A three-stop mail run around a working lighthouse. You have one hour to reach the mill, fish market and brass yard, then make the last connection at South Slip.

**[Download the game](https://github.com/caeser-liu/herring-sound/archive/refs/heads/main.zip)** · Unzip and open `index.html` in a modern browser. Plays offline.

## Game camera

![The mail launch rounding the south reef on its way to Mill Wharf](Herring-Sound-Pilot.jpg)

## From above

![The same launch and course seen vertically, with a clear view of the four landing points](Herring-Sound-Chart.jpg)

### Level design

The four berths sit on a loop. The tall striped lighthouse keeps the player oriented through camera changes. The mill sails point west, glazed red roofs mark the northern fish store, and the long reach of the yellow crane singles out the shipyard. Small reefs pull the player out into the channels. White leading lights mark the final approach home.

The two frames capture the same instant. The pilot lens looks down at 55 degrees, and the chart looks straight down. Both are orthographic renders of a Blender environment. The launch has 32 headings in each view. A depth pass lets it move behind tall scenery.

The browser plans a passage on a clearance field baked from 1,172 projected obstacle shapes. Each step has room for the hull to turn. Testing all 12 directed passages against the high-resolution shoreline gave a minimum centre clearance of 0.614 model units across 6,119 route samples. The vessel is just under 1.00 unit long.

### Playing

- Choose a labelled pier or click a point in open water. A new destination changes the route immediately.
- Use **1**, **2** and **3** to collect the bags in any order. Return with **0**. Each stop takes two minutes to load. The clock waits while you decide.
- Press **M** to switch views, **H** to hide the interface, **Space** to pause or **R** to restart.

Two of the six possible pickup orders beat the deadline without extra waypoints. Try to read the route from the silhouettes before switching to the chart.

*Foldleaf Motion · Environment, props, camera layout and playable prototype. Original portfolio work. All rights reserved.*
