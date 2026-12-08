const express = require('express')
const userController = require('../controller/userController')
const authMiddleware = require('../Middlewares/authMiddleware')
const multerMiddleware = require('../Middlewares/multerMiddleware')
const bookController = require('../controller/bookController')
const adminAuthMiddleware = require('../Middlewares/adminAuthMiddleware')

const router = new express.Router()

//-------------------------public-------------------------------------------
router.post('/register', userController.registerController)
router.post('/login', userController.loginController)
router.post('/google-login', userController.googleLogin)
router.get('/homebooks', bookController.getHomePageBookController)

//-------------------------authorized user----------------------------------
router.put('/user/edit/:id', authMiddleware, multerMiddleware.single('picture'), userController.userEditController)
router.post('/add-book', authMiddleware, multerMiddleware.array('uploadImages', 3), bookController.addBookController)
router.get('/all-books', authMiddleware, bookController.getBooksPageBookController)
router.get('/user-books', authMiddleware, bookController.getUserBookContoller)
router.get('/bought-books', authMiddleware, bookController.getUserBoughtBookContoller)
router.get('/single-book/:id', authMiddleware, bookController.getSingleBookContoller)
//get book via api
router.post('/books-ai', authMiddleware, bookController.generateBookAbstractController)
router.delete('/remove-book/:id', authMiddleware, bookController.removeBookContoller)
router.get('/make-payment/:id', authMiddleware, bookController.bookpaymentController)
router.post('/verify-payment', bookController.verifyPaymentController)

//-------------------------admin--------------------------------------------
router.get('/books', adminAuthMiddleware, bookController.getAllBooksController)
router.put('/book-update/:id', adminAuthMiddleware, bookController.approveBooksController)
router.get('/all-users', adminAuthMiddleware, userController.getAllUsersContoller)

module.exports = router