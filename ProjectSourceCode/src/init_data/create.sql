DROP TABLE IF EXISTS groups;
CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    group_name VARCHAR(100) NOT NULL,
    group_code CHAR(6) UNIQUE NOT NULL CHECK (group_code ~ '^[0-9]{6}$'),
    demo_created_at TIMESTAMPTZ DEFAULT NULL -- only set for /demo households, which are deleted after a day
);

DROP TABLE IF EXISTS users;
CREATE TABLE users (
    username VARCHAR(50) PRIMARY KEY,
    password CHAR(60) NOT NULL,
    high_score INT DEFAULT 0,
    group_id INT REFERENCES groups(id) ON DELETE SET NULL DEFAULT NULL,
    color VARCHAR(10) DEFAULT NULL -- avatar color, if they picked one
);

DROP TABLE IF EXISTS tasks;
CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    group_id INT REFERENCES groups(id) ON DELETE CASCADE,
    task_name TEXT NOT NULL,
    assigned_user VARCHAR(50) REFERENCES users(username) ON DELETE SET NULL,
    completed BOOLEAN DEFAULT FALSE,
    frequency VARCHAR(20) NOT NULL DEFAULT 'daily',
    due_date DATE NOT NULL DEFAULT CURRENT_DATE,
    completed_at TIMESTAMPTZ DEFAULT NULL,
    available_on DATE DEFAULT NULL -- a repeat can't be ticked off before this day
);

-- Guests, bills and house events, shown on the group calendar
DROP TABLE IF EXISTS events;
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('guest', 'bill', 'event')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL CHECK (end_date >= start_date),
    repeats VARCHAR(10) NOT NULL DEFAULT 'never' CHECK (repeats IN ('never', 'weekly', 'monthly'))
);

-- What the loser of the week does for the winner. A week without a row uses the last one picked.
DROP TABLE IF EXISTS rewards;
CREATE TABLE rewards (
    group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    week_start DATE NOT NULL,
    reward VARCHAR(20) NOT NULL,
    PRIMARY KEY (group_id, week_start)
);

-- Time off. Everyone gets three hearts a month, counted by the first day.
DROP TABLE IF EXISTS hearts;
CREATE TABLE hearts (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    first_day DATE NOT NULL,
    last_day DATE NOT NULL CHECK (last_day >= first_day),
    reason VARCHAR(50) NOT NULL
);

-- Devices that turned on push notifications
DROP TABLE IF EXISTS push_subscriptions;
CREATE TABLE push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    username VARCHAR(50) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL
);

-- One waiting reminder per task, gone once it's dismissed
DROP TABLE IF EXISTS reminders;
CREATE TABLE reminders (
    task_id INT PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
    from_user VARCHAR(50) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
