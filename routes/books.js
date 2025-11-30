var express = require('express');
var router = express.Router();
const Book = require('../models').Book
const {Op} = require('sequelize');

function asyncHandler(cb){
  return async(req, res, next) => {
    try {
      await cb(req, res, next)
    } catch(error){
      // Forward error to the global error handler
      next(error);
    }
  }
}

/* GET book listings. */
router.get('/', asyncHandler(async (req, res, next) => {
    const limit = 5; // Number of items per page
    const currentPage = parseInt(req.query.page) || 1;
    const offset = (currentPage - 1) * limit; // Calculate offset

    try {
        const { count, rows } = await Book.findAndCountAll({
            limit: limit,
            offset: offset,
            order: [['author', 'DESC']] // Optional: order results
        });

        const totalPages = Math.ceil(count / limit);

        // Render the Pug template and pass all necessary data
        res.render('index', {
            books: rows, // The actual data for the current page
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: count,
            // Utility function to generate page links in Pug
            generatePageLink: (page) => `?page=${page}` 
        });

    } catch (err) {
        next(err);
    }
}));

//using like operator on Book table to match search term to book data fields
router.post('/', asyncHandler(async (req, res, next) =>{
  console.log(req.body);
  let searchTerm = req.body.search;
  const books = await Book.findAll({
      where: {
        [Op.or]: [
           {title: {[Op.like]: `%${searchTerm}%`}},
           {author: {[Op.like]: `%${searchTerm}%`}},
           {genre: {[Op.like]: `%${searchTerm}%`}},
           {year: {[Op  .like]: `%${searchTerm}%`}},
        ]
      }
  });
  if(books){
    res.render('index', {title: 'Books', books });
  }else{
    const err = new Error('No results found.');
    err.status = 404;
    res.render('error', {err});
  }
}));

//renders new book form
router.get('/new', asyncHandler(async (req, res, next) => {
 
    res.render('new_book', {title: 'New Book'});
}));

//submits new book data to Book table in library db
router.post('/new', asyncHandler(async (req, res, next) => {
  let book;
  try{
    book = await Book.create(req.body);
    res.redirect('/books/' + book.id);
  }catch(err){
     if(error.name === "SequelizeValidationError") { // checking the error
      book = await Book.build(req.body);
      res.render("new_book", { book, errors: error.errors, title: "New Book" })
    } else {
      throw error; // error caught in the asyncHandler's catch block
    }  
  }
}));

//gets book by id and loads update_book view with form
router.get('/:id', asyncHandler(async (req, res, next) => {
  const book = await Book.findByPk(req.params.id);
  if(book){
    res.render('update_book', {book, title: book.title});
  }
  else{
    let error = new Error('Not Found');
    error.message = "Page not found";
    error.status = 404;
    res.render('page-not-found', {title: 'Error', error});
  }
}));

//updates the book at :id param
router.post("/:id", asyncHandler(async (req, res, next) => {
  let book;
  try{
    book = await Book.findByPk(req.params.id);
    if(book){
      await book.update(req.body);
      res.redirect('/books');
    } else {
      res.sendStatus(404);
    }
  } catch(err){
      if(err.name === "SequelizeValidationError") {
        book = await Book.build(req.body);
        book.id = req.params.id;
        res.render("update_book", {book, errors: err.errors, title: book.title});
      }else{
        throw err;
      }
  }
}));

//destroys book entry in library db
router.post('/:id/delete', asyncHandler(async (req, res, next) => {
  const book = await Book.findByPk(req.params.id);
  book.destroy();
  res.redirect('/');
}));



module.exports = router;
