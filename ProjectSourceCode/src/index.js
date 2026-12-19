// *****************************************************
// <!-- Section 1 : Import Dependencies -->
// *****************************************************

const express = require('express'); // To build an application server or API
const app = express();
const handlebars = require('express-handlebars');
const Handlebars = require('handlebars');
const path = require('path');
const db = require('./database');
const bodyParser = require('body-parser');
const session = require('express-session'); // To set the session object. To store or access session data, use the `req.session`, which is (generally) serialized as JSON by the store.
const SessionStore = require('connect-pg-simple')(session); // Keeps sessions in the database
const bcrypt = require('bcryptjs'); //  To hash passwords
const axios = require('axios'); // To make HTTP requests from our server. We'll learn more about it in Part C.
const fs = require('fs');
const { displayName, isDemoUser, createDemo, deleteExpiredDemos } = require('./demo');
const { todayFor } = require('./dates');
const { addAvatarColors } = require('./avatars');
const { Accounts, MIN_PASSWORD_LENGTH } = require('./accounts');
const { LOCK_MINUTES, LoginLimit } = require('./login-limit');
const Tasks = require('./tasks');
const Events = require('./events');
const Reminders = require('./reminders');
const { Hearts } = require('./hearts');
const { Rewards } = require('./rewards');
const { Notifications } = require('./notifications');
const catchErrors = require('./routes/catch-errors');
const addAccountRoutes = require('./routes/account');
const addTaskRoutes = require('./routes/tasks');
const addCalendarRoutes = require('./routes/calendar');
const addRoundupRoutes = require('./routes/roundup');
const addReminderRoutes = require('./routes/reminders');
const addRewardRoutes = require('./routes/rewards');
const addNotificationRoutes = require('./routes/notifications');
const addErrorPages = require('./routes/errors');

// *****************************************************
// <!-- Section 2 : Connect to DB -->
// *****************************************************

// Handlebars.registerHelper('hint_onClick', function(param1) {
//   return new Handlebars.SafeString(`onclick="hint('${param1}')"`);});

// create `ExpressHandlebars` instance and configure the layouts and partials dir.
const hbs = handlebars.create({
  extname: 'hbs',
  layoutsDir: __dirname + '/views/layouts',
  partialsDir: __dirname + '/views/partials',
  helpers: {
      eq: (a, b) => a === b, // Custom helper to check if values are equal
      rank: index => index + 1, // Lists count from 0, ranks from 1
      displayName,
      concat: (a, b) => `${a}${b}`,
      canFinish: task => Boolean(task.assigned_user) && !task.isLater
  }
});
/*
hbs.handlebars.keyboardTyping('range', (start, end) => {

});
*/

// Each of these looks after one part of the database
const accounts = new Accounts(db);
const loginLimit = new LoginLimit(db);
const tasks = new Tasks(db);
const events = new Events(db);
const reminders = new Reminders(db);
const rewards = new Rewards(db);
const hearts = new Hearts(db);
const notifications = new Notifications(db, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

// test your database
db.connect()
  .then(obj => {
    console.log('Database connection successful'); // you can view this message in the docker compose logs
    obj.done(); // success, release the connection;
  })
  .catch(error => {
    console.log('ERROR:', error.message || error);
  });

// *****************************************************
// <!-- Section 3 : App Settings -->
// *****************************************************

// Register `hbs` as our view engine using its bound `engine()` function.
app.engine('hbs', hbs.engine);
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
console.log(__dirname);
app.use(bodyParser.json()); // specify the usage of JSON for parsing request body.
//app.set('resources',path.join(__dirname,'resources'));
app.use(express.static(path.join(__dirname, '../public')));
// path join is taking you to rpository 

// Online, the host handles https and passes requests on. This lets the app know they were secure.
app.set('trust proxy', 1);

// Only the portfolio site may show the app inside its own page
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "frame-ancestors 'self' https://erpoulas.com");
  next();
});

// initialize session variables
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    saveUninitialized: false,
    resave: false,
    store: new SessionStore({ pgPromise: db, tableName: 'session' }),
    cookie: { secure: 'auto', sameSite: 'lax' }, // other sites can't send requests as you
  })
);

app.use(
  bodyParser.urlencoded({
    extended: true,
  })
);


// Sends people who aren't logged in to the login page
const requireLogin = (req, res, next) => {
    if (!req.session.user) {
      return res.redirect('/login');
    }
    next();
};

// Lets every page show the demo banner
app.use((req, res, next) => {
  res.locals.isDemo = isDemoUser(req.session.user);
  next();
});

// A demo stays in its own household, so it can't create or join a real one
app.use(['/group-selection', '/create-group', '/join-group'], (req, res, next) => {
  if (res.locals.isDemo) return res.redirect('/home');
  next();
});

app.get('/demo', (req, res) => {
  if (req.session.user && !res.locals.isDemo) return res.redirect('/home');
  res.status(200).render('pages/demo', { pageClass: 'blank-page' });
});

app.post('/demo', async (req, res) => {
  if (req.session.user && !res.locals.isDemo) return res.redirect('/home');
  try {
    await deleteExpiredDemos(db);
    const demo = await createDemo(db, todayFor(req));
    req.session.user = demo.username;
    req.session.groupId = demo.groupId;
    // Browsers block cookies inside another site's page unless they're marked like this.
    // Only demos get it, so real accounts stay protected.
    if (req.secure && req.get('Sec-Fetch-Dest') === 'iframe') {
      req.session.cookie.sameSite = 'none';
      req.session.cookie.partitioned = true;
    }
    res.redirect('/tasks');
  } catch (err) {
    console.error('Could not start a demo:', err);
    res.status(500).render('pages/demo', {
      message: "The demo isn't available right now. Please try again later.",
      error: true,
      pageClass: 'blank-page'
    });
  }
});

app.get('/', (req, res) => {
  res.status(200).render('pages/welcome', { pageClass: 'welcome-page' });
});

app.get('/welcome', (req, res) => {
  res.status(200).render('pages/welcome', { pageClass: 'welcome-page' });
});

app.get('/register', (req, res) => {
  res.status(200).render('pages/register', { pageClass: 'blank-page' });
});

app.get('/login', (req, res) => {
    res.status(200).render('pages/login', { pageClass: 'blank-page' });
});


app.get('/group-selection', requireLogin, (req, res) => {
  res.status(200).render('pages/group-selection', { username: req.session.user, pageClass: 'blank-page' });
});

// login creates a user session if the user passes in the correct
// / valid credentials. If invalid or wrong credentials were passed in
// the login page is rendered again. Otherwise on sucessful login
// the home page is rendered

app.post('/login', catchErrors(async (req, res) => {
  if (!(await loginLimit.allowTry(req.body.username))) {
    return res.status(429).render('pages/login', {
      message: `Too many tries. Please wait ${LOCK_MINUTES} minutes and try again.`,
      error: true,
      pageClass: 'blank-page'
    });
  }
  const user = await db.oneOrNone(`SELECT username, password, group_id FROM users WHERE username = $1`, [req.body.username]);
  const match = user && await bcrypt.compare(String(req.body.password), user.password);
  if (!match) {
    return res.status(400).render('pages/login', { message: "Wrong Password or Username", error: true, pageClass: 'blank-page' });
  }

  await loginLimit.clear(user.username);
  req.session.user = user.username;
  req.session.groupId = user.group_id;
  res.redirect(user.group_id ? '/home' : '/group-selection');
}));

app.get('/logout', (req,res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Failed to destroy session:', err);
      return res.status(500).render('pages/logout', { 
        message: 'Could not log out. Please try again later.',
        error: true
      });
    }
    res.locals.isDemo = false; // the demo banner doesn't belong on the logged out page
    res.status(200).render('pages/logout', { 
      message: 'You have successfully logged out.',
      error: false
    });
  });
});

app.post('/register', catchErrors(async (req, res) => {
    //hash the password using bcrypt library
    
    // register creates a new user in the user database. It takes
    // the information that the user passes in (username, password)
    // and creates and inserts a new user into the user database

    const username = req.body.username;
    const password = String(req.body.password || '');
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).render('pages/register', {
        message: `Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`,
        error: true,
        pageClass: 'blank-page'
      });
    }
    const addUserQuery = `insert into users (username, password, high_score, group_id ) values ($1, $2, 0, NULL);`;
    if (username) {
    const hash = await bcrypt.hash(password, 10);
    db.any(addUserQuery,[username, hash])
    // if query execution succeeds
    // query results can be obtained
    // as shown below
    .then(data => {
        res.status(200).render('pages/login',{message: "Successful registration!", pageClass: 'blank-page' });
    })
    // if query execution fails
    // send error message
    .catch(err => {
      res.status(400).render('pages/register',{message: "Username already taken, try again", error: true, pageClass: 'blank-page' });
    });
  }
  else{
    console.log('uh oh spaghettio');
    res.status(400).render('pages/register',{message: "Something Went Wrong", error: true, pageClass: 'blank-page' });
  }
}));

app.post('/create-group', requireLogin, catchErrors(async (req, res) => {
  const { groupName } = req.body;
  const groupCode = Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit code

  // Insert new group
  const group = await db.one(`INSERT INTO groups (group_name, group_code) VALUES ($1, $2) RETURNING id`, 
                             [groupName, groupCode]);

  // Update user to join this group
  await db.none(`UPDATE users SET group_id = $1 WHERE username = $2`, [group.id, req.session.user]);

  req.session.groupId = group.id; // Store group in session
  res.redirect('/home'); // Redirect to home after group creation
}));

app.post('/join-group', requireLogin, catchErrors(async (req, res) => {
  const { groupCode } = req.body;

  // Find group by code
  const group = await db.oneOrNone(`SELECT id FROM groups WHERE group_code = $1 AND demo_created_at IS NULL`, [groupCode]);

  if (!group) {
      return res.status(400).render('pages/group-selection', { message: "Invalid group code", error: true, username: req.session.user, pageClass: 'blank-page' });
  }

  // Update user to join this group
  await db.none(`UPDATE users SET group_id = $1 WHERE username = $2`, [group.id, req.session.user]);

  req.session.groupId = group.id; // Store group in session
  res.redirect('/home'); // Redirect to home after joining
}));

// const ensureInGroup = (req, res, next) => {
//   if (!req.session.groupId) {
//       return res.redirect('/group-selection'); // Force users to pick a group
//   }
//   next();
// };


app.use(requireLogin);
app.use(addAvatarColors(db));

addAccountRoutes(app, { accounts, hearts });
addTaskRoutes(app, { tasks, reminders });
addCalendarRoutes(app, { tasks, events, hearts });
addRoundupRoutes(app, { db, tasks, rewards, hearts });
addRewardRoutes(app, { rewards });
addReminderRoutes(app, { reminders, notifications });
addNotificationRoutes(app, { notifications });

app.get('/settings', async (req, res) => {
  try {
    const username = req.session.user;
    const groupId = req.session.groupId;

    if (!groupId) {
      return res.redirect('/group-selection'); // Redirect if the user is not in a group
    }

    // 1. Fetch Group Info (Now including group_code instead of group_id)
    const groupInfo = await db.oneOrNone(`
      SELECT group_name, group_code FROM groups WHERE id = $1
    `, [groupId]);

    // 2. Fetch Group Members and Their Completed Tasks
    const groupMembers = await db.any(`
      SELECT users.username, COUNT(tasks.id) AS completed_tasks
      FROM users
      LEFT JOIN tasks ON users.username = tasks.assigned_user AND tasks.completed = TRUE
      WHERE users.group_id = $1
      GROUP BY users.username
      ORDER BY completed_tasks DESC;
    `, [groupId]);

    // 3. Fetch the Logged-in User's Completed Task Count
    const userCompletedTasks = await db.oneOrNone(`
      SELECT COUNT(id) AS completed_tasks FROM tasks WHERE assigned_user = $1 AND completed = TRUE;
    `, [username]);

    res.status(200).render('pages/settings', {
      group_name: groupInfo?.group_name || "Unknown Group",
      group_code: groupInfo?.group_code || "N/A", // Using group_code instead of group_id
      group_members: groupMembers,
      your_username: username,
      your_completed_tasks: userCompletedTasks?.completed_tasks || 0,
      pageClass: 'settings-page'
    });

  } catch (err) {
    console.error("ERROR in /settings route:", err);
    res.status(500).render('pages/settings', { message: "Error fetching settings data." });
  }
});


app.get('/home', (req, res) => {
  // displays information for the home screen, displays the user's data
  // their username, scores, etc
  db.any(`select * from users where username = $1`, [req.session.user])
  .then( async (rows) => {
    res.status(200).render('pages/home', {
      high_score: rows[0].high_score,
      heartsLeft: await hearts.countLeft(req.session.user, todayFor(req)),
      reminders: await reminders.findWaitingFor(req.session.user),
      pageClass: 'homepage'
    });
  })
  .catch(err => {
    console.log("Error data was not fetched")
    console.error(err.message);
    res.status(500).render('pages/leaderboard', {message: "Error fetching data"});
  });
});

app.get('/leaderboard', function (req, res) {
  // loads the leaderboard: everyone in your household, ranked by karma
  
    var usersRanked = `select username, high_score from users where group_id = $1 order by high_score desc, username;`
  
    // use task to execute multiple queries
    db.any(usersRanked, [req.session.groupId])
      // if query execution succeeds
      // query results can be obtained
      // as shown below
      .then(data => {
        res.status(200).render('pages/leaderboard', {
          users: data,
          username: req.session.user,
          pageClass: 'homepage'
        });
      })
      // if query execution fails
      // send error message
      .catch(err => {
        console.log("Error users were not fetched")
        console.error(err.message);
        res.status(200).render('pages/leaderboard', {
          message: 'Error fetching using data',
          pageClass: 'homepage'
        });
      });
  }
  
  );

// These come last, so they only catch what nothing else answered
addErrorPages(app);

// Vercel and the tests start the app themselves. Docker runs this file, so there it starts here.
if (require.main === module) {
  app.listen(3000);
  console.log('Server is listening on port 3000');
}

module.exports = app;
