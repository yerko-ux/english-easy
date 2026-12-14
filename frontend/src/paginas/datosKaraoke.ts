// Material de practica local. Las cuatro canciones nuevas proceden de los
// archivos MP4 y letras proporcionados por la usuaria.
// Los tiempos de inicio son referencias ajustables desde la interfaz.

export interface EstrofaKaraoke {
  nombre: string;
  inicio: number;
  lineas: string[];
}

export interface CancionKaraoke {
  id: string;
  titulo: string;
  artista: string;
  audio: string;
  duracion: number;
  bpm: number;
  estrofas: EstrofaKaraoke[];
}

export const CANCIONES: CancionKaraoke[] = [
  {
    id: "i-will", titulo: "I Will", artista: "The Beatles",
    audio: "/audio/i-will.m4a", duracion: 106.16, bpm: 92,
    estrofas: [
      { nombre: "Verse 1", inicio: 5, lineas: [
        "Who knows how long I've loved you?", "You know I love you still",
        "Will I wait a lonely lifetime?", "If you want me to, I will",
      ] },
      { nombre: "Verse 2", inicio: 29, lineas: [
        "For if I ever saw you", "I didn't catch your name",
        "But it never really mattered", "I will always feel the same",
      ] },
      { nombre: "Bridge", inicio: 49, lineas: [
        "Love you forever and forever", "Love you with all my heart",
        "Love you whenever we're together", "Love you when we're apart",
      ] },
      { nombre: "Verse 3", inicio: 67, lineas: [
        "And when at last, I find you", "Your song will fill the air",
        "Sing it loud so I can hear you", "Make it easy to be near you",
        "For the things you do endear you to me", "Oh, you know, I will", "I will",
      ] },
      { nombre: "Outro", inicio: 98, lineas: [
        "Mm-mm-mm-mm-mm, mm-mm-mm-mm", "Da-da-da-da-da-da-da",
      ] },
    ],
  },
  {
    id: "friends", titulo: "We're Going to Be Friends", artista: "The White Stripes",
    audio: "/audio/friends.m4a", duracion: 142.06, bpm: 92,
    estrofas: [
      { nombre: "Verse 1", inicio: 8, lineas: [
        "Fall is here, hear the yell", "Back to school, ring the bell",
        "Brand new shoes, walking blues", "Climb the fence, books and pens",
        "I can tell that we are gonna be friends", "I can tell that we are gonna be friends",
      ] },
      { nombre: "Verse 2", inicio: 31, lineas: [
        "Walk with me, Suzy Lee", "Through the park and by the tree",
        "We will rest upon the ground", "And look at all the bugs we found",
        "Safely walk to school without a sound", "Safely walk to school without a sound",
      ] },
      { nombre: "Verse 3", inicio: 54, lineas: [
        "Here we are, no one else", "We walk to school all by ourselves",
        "There's dirt on our uniforms", "From chasing all the ants and worms",
        "We clean up and now it's time to learn", "We clean up and now it's time to learn",
      ] },
      { nombre: "Verse 4", inicio: 77, lineas: [
        "Numbers, letters, learn to spell", "Nouns and books, and show and tell",
        "Playtime, we will throw the ball", "Back to class, through the hall",
        "Teacher marks our height against the wall", "Teacher marks our height against the wall",
      ] },
      { nombre: "Bridge", inicio: 100, lineas: [
        "And we don't notice any time pass", "We don't notice anything",
        "We sit side by side in every class", "Teacher thinks that I sound funny",
        "But she likes the way you sing",
      ] },
      { nombre: "Verse 5", inicio: 118, lineas: [
        "Tonight, I'll dream while I'm in bed", "When silly thoughts go through my head",
        "About the bugs and alphabet", "And when I wake tomorrow, I'll bet",
        "That you and I will walk together again",
      ] },
      { nombre: "Outro", inicio: 134, lineas: [
        "I can tell that we are gonna be friends",
        "Yes, I can tell that we are gonna be friends",
      ] },
    ],
  },
  {
    id: "wind-of-change", titulo: "Wind of Change", artista: "Scorpions",
    audio: "/audio/wind-of-change.m4a", duracion: 274.18, bpm: 76,
    estrofas: [
      { nombre: "Verse 1", inicio: 35, lineas: [
        "I follow the Moskva", "Down to Gorky Park",
        "Listening to the wind of change", "An August summer night",
        "Soldiers passing by", "Listening to the wind of change",
      ] },
      { nombre: "Verse 2", inicio: 69, lineas: [
        "The world is closing in", "And did you ever think",
        "That we could be so close, like brothers?", "The future's in the air",
        "I can feel it everywhere", "Blowing with the wind of change",
      ] },
      { nombre: "Chorus", inicio: 101, lineas: [
        "Take me to the magic of the moment", "On a glory night",
        "Where the children of tomorrow dream away", "In the wind of change",
      ] },
      { nombre: "Verse 3", inicio: 125, lineas: [
        "Walking down the street", "And distant memories",
        "Are buried in the past forever", "I follow the Moskva",
        "And down to Gorky Park", "Listening to the wind of change",
      ] },
      { nombre: "Chorus", inicio: 151, lineas: [
        "Take me (Take me) to the magic of the moment",
        "On a glory night (A glory night)",
        "Where the children of tomorrow share their dreams (Share their dreams)",
        "With you and me (With you and me)",
        "Take me (Take me) to the magic of the moment",
        "On a glory night (A glory night)",
        "Where the children of tomorrow dream away (Dream away)",
        "In the wind of change (The wind of change)",
      ] },
      { nombre: "Bridge", inicio: 197, lineas: [
        "The wind of change", "Blows straight into the face of time",
        "Like a storm wind that will ring the freedom bell", "For peace of mind",
        "Let your balalaika sing", "What my guitar wants to say (Say)",
      ] },
      { nombre: "Chorus", inicio: 238, lineas: [
        "Take me (Take me) to the magic of the moment",
        "On a glory night (A glory night)",
        "Where the children of tomorrow share their dreams (Share their dreams)",
        "With you and me (With you and me)",
        "Take me (Take me) to the magic of the moment",
        "On a glory night (A glory night)",
        "Where the children of tomorrow dream away (Dream away)",
        "In the wind of change (The wind of change)",
      ] },
    ],
  },
  {
    id: "stand-by-me", titulo: "Stand By Me", artista: "Ben E. King",
    audio: "/audio/stand-by-me.m4a", duracion: 171.67, bpm: 118,
    estrofas: [
      { nombre: "Verse 1", inicio: 9, lineas: [
        "When the night has come", "And the land is dark",
        "And the moon is the only light we'll see",
        "No I won't be afraid, no I won't be afraid",
        "Just as long as you stand, stand by me",
      ] },
      { nombre: "Chorus", inicio: 42, lineas: [
        "And darlin', darlin', stand by me, oh now now stand by me",
        "Stand by me, stand by me",
      ] },
      { nombre: "Verse 2", inicio: 61, lineas: [
        "If the sky that we look upon", "Should tumble and fall",
        "And the mountains should crumble to the sea",
        "I won't cry, I won't cry, no I won't shed a tear",
        "Just as long as you stand, stand by me",
      ] },
      { nombre: "Chorus", inicio: 95, lineas: [
        "And darlin', darlin', stand by me, oh stand by me",
        "Stand by me, stand by me, stand by me, yeah",
      ] },
      { nombre: "Chorus", inicio: 144, lineas: [
        "And darlin', darlin', stand by me, oh stand by me",
        "Stand by me, stand by me, stand by me, yeah",
      ] },
      { nombre: "Bridge", inicio: 160, lineas: [
        "Whenever you're in trouble won't you stand by me, oh now now stand by me",
        "Oh stand by me, stand by me, stand by me",
      ] },
      { nombre: "Outro", inicio: 145, lineas: [
        "Darlin', darlin', stand by me, stand by me",
        "Oh stand by me, stand by me, stand by me",
      ] },
    ],
  },
  {
    id: "titanium", titulo: "Titanium", artista: "David Guetta ft. Sia",
    audio: "/audio/titanium.mp3", duracion: 245.28, bpm: 126,
    estrofas: [
      { nombre: "Verse 1", inicio: 10, lineas: [
        "You shout it out, but I can't hear a word you say", "And talking loud, not saying much",
        "I'm criticized, but all your bullets ricochet", "Shoot me down, but I get up",
      ] },
      { nombre: "Chorus", inicio: 43, lineas: [
        "I'm bulletproof, nothing to lose", "Fire away, fire away", "Ricochet, you take your aim",
        "Fire away, fire away", "You shoot me down, but I won't fall", "I am titanium",
        "You shoot me down, but I won't fall", "I am titanium",
      ] },
      { nombre: "Verse 2", inicio: 101, lineas: [
        "Cut me down, but it's you who'll have further to fall", "Ghost town and haunted love",
        "Raise your voice, sticks and stones may break my bones", "Talking loud, not saying much",
      ] },
      { nombre: "Chorus", inicio: 133, lineas: [
        "I'm bulletproof, nothing to lose", "Fire away, fire away", "Ricochet, you take your aim",
        "Fire away, fire away", "You shoot me down, but I won't fall", "I am titanium",
        "You shoot me down, but I won't fall", "I am titanium", "I am titanium", "I am titanium",
      ] },
      { nombre: "Bridge", inicio: 191, lineas: [
        "Stone hard, machine gun", "Firing at the ones who run", "Stone hard, love's bulletproof glass",
      ] },
      { nombre: "Chorus", inicio: 213, lineas: [
        "You shoot me down, but I won't fall", "I am titanium",
        "You shoot me down, but I won't fall", "I am titanium",
        "You shoot me down, but I won't fall", "I am titanium",
        "You shoot me down, but I won't fall", "I am titanium", "I am titanium",
      ] },
    ],
  },
  {
    id: "ibiza", titulo: "I Took A Pill In Ibiza", artista: "Mike Posner",
    audio: "/audio/ibiza.mp3", duracion: 194.98, bpm: 102,
    estrofas: [
      { nombre: "Verse 1", inicio: 8, lineas: [
        "I took a pill in Ibiza to show Avicii I was cool",
        "And when I finally got sober, felt 10 years older",
        "But f- it, it was something to do",
        "I'm living out in LA, I drive a sports car just to prove",
        "I'm a real big baller 'cause I made a million dollars",
        "And I spend it on girls and shoes",
      ] },
      { nombre: "Chorus", inicio: 46, lineas: [
        "But you don't wanna be high like me", "Never really knowing why like me",
        "You don't ever wanna step off that roller coaster and be all alone",
        "You don't wanna ride the bus like this", "Never knowing who to trust like this",
        "You don't wanna be stuck up on that stage singing", "Stuck up on that stage singing",
        "All I know are sad songs, sad songs", "Darling, all I know are sad songs, sad songs",
        "I-I know are sad songs", "I-I know are sad songs", "I-I know are sad songs", "I-I know are sad songs",
      ] },
      { nombre: "Verse 2", inicio: 110, lineas: [
        "I'm just a singer who already blew his shot", "I get along with old timers",
        "'Cause my name's a reminder of a pop song people forgot",
        "And I can't keep a girl, no", "'Cause as soon as the sun comes up",
        "I cut 'em all loose and work's my excuse", "But the truth is I can't open up",
      ] },
      { nombre: "Chorus", inicio: 146, lineas: [
        "But you don't wanna be high like me", "Never really knowing why like me",
        "You don't ever wanna step off that roller coaster and be all alone",
        "You don't wanna ride the bus like this", "Never knowing who to trust like this",
        "You don't wanna be stuck up on that stage singing", "Stuck up on that stage singing",
        "All I know are sad songs, sad songs", "Darling, all I know are sad songs, sad songs",
        "I-I know are sad songs", "I-I know are sad songs", "Sad songs", "I-I know are sad songs",
        "Sad songs", "I-I know are sad songs",
      ] },
    ],
  },
];
