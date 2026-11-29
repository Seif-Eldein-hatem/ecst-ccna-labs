// Temporary developer demo room for testing MCQ and exhibit rendering (Room 91 - Part B)
// NOTE: Delete this file's content before final delivery.

(function () {
  'use strict';

  // Named constants for the temporary demo room
  var DEMO_ROOM_ID = 91;
  var DEMO_MINUTES = 10;
  var POINTS_MCQ = 10;
  var POINTS_TEXT_EXHIBIT = 15;

  // Sample CLI exhibit text formatted with newlines for horizontal scroll testing
  var INTERFACE_EXHIBIT =
    'R1# show ip interface brief\n' +
    'Interface                  IP-Address      OK? Method Status                Protocol\n' +
    'GigabitEthernet0/0         10.10.1.1       YES manual up                    up\n' +
    'GigabitEthernet0/1         172.16.4.1      YES manual administratively down down\n' +
    'Loopback0                  1.1.1.1         YES manual up                    up';

  // Appends a demo room object onto the global window.SEED array.
  // Receives: room (room object conforming to docs/CONTRACT.md).
  // Returns: nothing.
  function addDemoRoom(room) {
    if (!window.SEED) {
      window.SEED = [];
    }
    window.SEED.push(room);
  }

  // Register temporary Room 91 with 2 MCQ tasks and 1 text task with an exhibit
  addDemoRoom({
    id: DEMO_ROOM_ID,
    title: 'MCQ & Exhibit Demo',
    cat: 'Routing & Switching',
    diff: 'Easy',
    min: DEMO_MINUTES,
    desc: 'Temporary demo room verifying multiple-choice questions, CLI exhibits, and post-solve explanations.',
    qs: [
      {
        id: 0,
        type: 'mcq',
        q: 'What is the default administrative distance (AD) of an OSPF route on a Cisco IOS router?',
        options: ['90', '100', '110', '120'],
        correct: 2,
        pts: POINTS_MCQ,
        explain: 'Cisco IOS assigns OSPF a default administrative distance of 110 (EIGRP internal is 90, RIP is 120).'
      },
      {
        id: 1,
        type: 'mcq',
        q: 'Which Spanning Tree Protocol (STP) port state learns MAC addresses without forwarding user data frames?',
        options: ['Blocking', 'Listening', 'Learning', 'Forwarding'],
        correct: 2,
        pts: POINTS_MCQ,
        explain: 'In the Learning state, a switch populates its MAC address table from incoming frames while still dropping user data.'
      },
      {
        id: 2,
        type: 'text',
        exhibit: INTERFACE_EXHIBIT,
        q: 'Based on the exhibit above, which interface is currently shut down by configuration? (use full name or g0/1)',
        a: 'gigabitethernet0/1;g0/1;gi0/1',
        pts: POINTS_TEXT_EXHIBIT,
        explain: 'GigabitEthernet0/1 shows "administratively down / down", which indicates the shutdown command is active on that interface.'
      }
    ]
  });
})();
