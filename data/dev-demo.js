// Temporary developer demo room for testing MCQ and exhibit rendering (Room 91 - Part B)
// NOTE: Delete this file's content before final delivery.
window.SEED = (window.SEED || []).concat([
  {
    id: 91,
    title: 'MCQ & Exhibit Demo',
    cat: 'Routing & Switching',
    diff: 'Easy',
    min: 10,
    desc: 'Temporary demo room verifying multiple-choice questions, CLI exhibits, and post-solve explanations.',
    qs: [
      {
        id: 0,
        type: 'mcq',
        q: 'What is the default administrative distance (AD) of an OSPF route on a Cisco IOS router?',
        options: ['90', '100', '110', '120'],
        correct: 2,
        pts: 10,
        explain: 'Cisco IOS assigns OSPF a default administrative distance of 110 (EIGRP internal is 90, RIP is 120).'
      },
      {
        id: 1,
        type: 'mcq',
        q: 'Which Spanning Tree Protocol (STP) port state learns MAC addresses without forwarding user data frames?',
        options: ['Blocking', 'Listening', 'Learning', 'Forwarding'],
        correct: 2,
        pts: 10,
        explain: 'In the Learning state, a switch populates its MAC address table from incoming frames while still dropping user data.'
      },
      {
        id: 2,
        type: 'text',
        exhibit: [
          'R1# show ip interface brief',
          'Interface                  IP-Address      OK? Method Status                Protocol',
          'GigabitEthernet0/0         10.10.1.1       YES manual up                    up',
          'GigabitEthernet0/1         172.16.4.1      YES manual administratively down down',
          'Loopback0                  1.1.1.1         YES manual up                    up'
        ].join('\n'),
        q: 'Based on the exhibit above, which interface is currently shut down by configuration? (use full name or g0/1)',
        a: 'gigabitethernet0/1;g0/1;gi0/1',
        pts: 15,
        explain: 'GigabitEthernet0/1 shows "administratively down / down", which indicates the shutdown command is active on that interface.'
      }
    ]
  }
]);
