const express = require('express');
const router = express.Router();
const knex = require('../db/knex');


router.get('/', function (req, res, next) {
 const isAuth = req.isAuthenticated();
 if (isAuth) {
   const userId = req.user.id;
   // ensure `completed` column exists, then fetch tasks
   knex.schema.hasColumn('tasks', 'completed')
     .then(function (exists) {
       if (!exists) {
         return knex.schema.table('tasks', function (t) {
           t.boolean('completed').defaultTo(false);
         });
       }
     })
     .then(function () {
       return knex('tasks').select('*').where({user_id: userId});
     })
     .then(function (results) {
       res.render('index', {
         title: 'ToDo App',
         todos: results,
         isAuth: isAuth,
       });
     })
     .catch(function (err) {
       console.error(err);
       res.render('index', {
         title: 'ToDo App',
         isAuth: isAuth,
         errorMessage: [err.sqlMessage],
       });
     });
 } else {
   res.render('index', {
     title: 'ToDo App',
     isAuth: isAuth,
   });
 }
});

router.post('/', function (req, res, next) {
 const isAuth = req.isAuthenticated();
 const userId = req.user.id;
 const todo = req.body.add;
 const urgency = req.body.urgency || '中';
 const priority = req.body.priority || '中';
 // ensure `completed` column exists before inserting
 knex.schema.hasColumn('tasks', 'completed')
   .then(function (exists) {
     if (!exists) {
       return knex.schema.table('tasks', function (t) {
         t.boolean('completed').defaultTo(false);
       });
     }
   })
   .then(function () {
     return knex('tasks').insert({user_id: userId, content: todo, urgency: urgency, priority: priority, completed: false});
   })
   .then(function () {
     res.redirect('/')
   })
   .catch(function (err) {
     console.error(err);
     res.render('index', {
       title: 'ToDo App',
       isAuth: isAuth,
       errorMessage: [err.sqlMessage],
     });
   });
});

// toggle completion
router.post('/toggle/:id', function (req, res, next) {
  const userId = req.user.id;
  const taskId = req.params.id;
  knex('tasks').where({id: taskId, user_id: userId}).first()
    .then(function (task) {
      if (!task) {
        throw new Error('タスクが見つかりません');
      }
      const newVal = task.completed ? 0 : 1;
      return knex('tasks').where({id: taskId}).update({completed: newVal});
    })
    .then(function () {
      res.redirect('/');
    })
    .catch(function (err) {
      console.error(err);
      res.redirect('/');
    });
});

router.use('/signup', require('./signup'));
router.use('/signin', require('./signin'));
router.use('/logout', require('./logout'));
module.exports = router;

