const books = require('../Models/bookModel')
const stripe = require('stripe')(process.env.STRIPEKEY)
const { GoogleGenerativeAI } = require('@google/generative-ai')
exports.addBookController = async (req, res) => {
    console.log("inside add book controller");

    const { title, author, pages, imageUrl, price, discountPrice, abstract, publisher, isbn, language, category } = req.body

    const uploadImages = req.files.map(item => item.filename)

    const sellerEmail = req.payload

    console.log(title, author, pages, imageUrl, price, discountPrice, abstract, publisher, isbn, language, category, uploadImages, sellerEmail);

    const existingBook = await books.findOne({ title, sellerEmail })
    if (existingBook) {
        res.status(409).json("Book already exist...operation denied")
    }
    else {
        const newBook = await books.create({ title, author, pages, imageUrl, price, discountPrice, abstract, publisher, isbn, language, category, uploadImages, sellerEmail })
        res.status(200).json(newBook)
    }

}

//get latest 4 books
exports.getHomePageBookController = async (req, res) => {
    console.log("inside getHomePageBookController");

    const homebooks = await books.find().sort({ _id: -1 }).limit(4)
    res.status(200).json(homebooks)

}

//get all books apart from login user
exports.getBooksPageBookController = async (req, res) => {
    console.log("inside getHomePageBookController");

    const loginUseMail = req.payload
    const searchKey = req.query.search
    console.log(searchKey);

    const allbooks = await books.find({ sellerEmail: { $ne: loginUseMail }, title: { $regex: searchKey, $options: "i" } })
    res.status(200).json(allbooks)

}

//display book uploaded by login user
exports.getUserBookContoller = async (req, res) => {
    console.log("inside getUserBookContoller ");

    const loginUseMail = req.payload
    const userbooks = await books.find({ sellerEmail: loginUseMail })
    res.status(200).json(userbooks)

}

//get user bought books
exports.getUserBoughtBookContoller = async (req, res) => {
    console.log("inside getUserBoughtBookContoller ");

    const loginUseMail = req.payload
    const userboughtbooks = await books.find({ buyerEmail: loginUseMail })
    res.status(200).json(userboughtbooks)

}

//get single books
exports.getSingleBookContoller = async (req, res) => {
    console.log("inside getSingleBookContoller ");
    const { id } = req.params
    const bookDetails = await books.findById({ _id: id })
    res.status(200).json(bookDetails)

}

//remove book
exports.removeBookContoller = async (req, res) => {
    console.log("inside removeBookContoller ");
    const { id } = req.params
    const dltBook = await books.findByIdAndDelete({ _id: id })
    res.status(200).json(dltBook)

}

exports.bookpaymentController = async (req, res) => {
    console.log("inside bookpaymentController");
    const { id } = req.params
    const loginUserMail = req.payload
    const bookDetails = await books.findById({ _id: id })
    const session = await stripe.checkout.sessions.create({
        // payment_method_types: ['card'],
        line_items: [
            {
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: bookDetails.title
                    },
                    unit_amount: Math.round(bookDetails.discountPrice * 100)
                },
                quantity: 1

            }
        ],
        mode: 'payment',
        metadata: {
            bookId: id,
            buyerEmail: loginUserMail
        },
        success_url: `https://bootstore-frontend.vercel.app/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: 'https://bootstore-frontend.vercel.app'
    });
    console.log(session);
    res.status(200).json({ checkoutURL: session.url })

}

exports.verifyPaymentController = async (req, res) => {
    console.log("inside verifyPaymentContoller");
    const { sessionId } = req.body
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.payment_status == 'paid') {

        const bookid = session.metadata.bookId
        const email = session.metadata.buyerEmail

        const book = await books.findOne({ _id: bookid })
        book.status = 'Sold'
        book.buyerEmail = email
        await book.save()
        res.status(200).json({ message: "Payment Verified", book })


    }
    else {
        res.status(400).json("payment not completed")
    }


}


//get all books for admin
exports.getAllBooksController = async (req, res) => {
    console.log("inside getAllBooksController");
    try {
        const allbooks = await books.find()
        res.status(200).json(allbooks)
    } catch (err) {
        res.status(500).json(err)
    }
}

//update book status
exports.approveBooksController = async (req, res) => {
    console.log("inside approveBooksController");
    const { id } = req.params
    const book = await books.findById({ _id: id })
    book.status = 'Approved'
    await book.save()
    res.status(200).json(book)

}

//get book abstract
exports.generateBookAbstractController = async (req, res) => {
    console.log("inside generateBookAbstractController");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API)
    const { title } = req.body
    const model = genAI.getGenerativeModel({
        model: 'gemini-3.5-flash'
    })

    const result = await model.generateContent(`Give me short abstract of the blook ${title} as plain text`)
    // console.log(result);
    const reply = result.response

    res.status(200).json({
        success: true,
        content: reply.candidates[0].content.parts[0].text
    })
}







