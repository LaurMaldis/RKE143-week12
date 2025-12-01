const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/', async (req, res) => {
    const recipes = await db.query('SELECT * FROM recipe;');  
    res.json(recipes.rows);
});

router.post('/', async (req, res) => {
    const {recipename} = req.body;

    const data = await db.query("SELECT * FROM recipe WHERE recipename = $1;", [recipename]);

    console.log(data.rows);
    if(data.rows.length !== 0) {
        res.json({message: "recipe already exists"});
    } else {

        try {
            const result = await db.query("INSERT INTO recipe (recipename) VALUES ($1);", [recipename]);
            console.log(result.rowCount);
            res.status(200).json({message: `${result.rowCount} row was added.`});
        }
        catch(error) {
            console.log(error);
        }
        
    }

});

router.put('/', async (req, res) => {
    const {recipename, instructions} = req.body;
    const data = await db.query("SELECT * FROM recipe WHERE recipename = $1;", [recipename]);

    if(data.rows.length === 0) {
        res.json({message: "there no such recipe"});
    } else {
        try {
            const result = await db.query("UPDATE recipe SET instructions = $1 WHERE recipename = $2;", [instructions, recipename]);
            res.status(200).json({message: `${result.rowCount} row was updated.`});
        }
        catch(error) {
            console.log(error);
        }
    }

});

router.delete('/', async (req, res) => {

    const {recipename} = req.body;
    const data = await db.query("SELECT * FROM recipe WHERE recipename = $1;", [recipename]);

    if(data.rows.length === 0) {
        res.json({message: "there no such recipe"});
    } else {
        try {
            const result = await db.query("DELETE FROM recipe WHERE recipename = $1;", [recipename]);
            res.status(200).json({message: `${result.rowCount} row was deleted.`});
        }
        catch(error) {
            console.log(error);
        }
    }

});


router.post('/addingredientinrecipe', async (req, res) => {
    const { recipename, ingredientname } = req.body;

    try {
        // Kontrollib kas recipe ja incgredient suhe on olemas
        const exists = await db.query(`SELECT 1 FROM recipe a JOIN ingredientinrecipe c ON a.id = c.recipeid JOIN ingredient b ON b.id = c.ingredientid WHERE a.recipename = $1 AND b.ingredientname = $2;`, [recipename, ingredientname]);

        if (exists.rows.length > 0) {
            return res.json({ message: "record already exists" });
        }

        // 2. Veendub et ingredient on olemas, kui ei, siis lisab
        let ingredientResult = await db.query(`SELECT id FROM ingredient WHERE ingredientname = $1;`, [ingredientname]);

        let ingredientId;

        if (ingredientResult.rows.length === 0) {
            // Koostis osa ei ole, siis lisab selle
            const insertIngredient = await db.query(`INSERT INTO ingredient (ingredientname) VALUES ($1) RETURNING id;`, [ingredientname]);

            ingredientId = insertIngredient.rows[0].id;
        } else {
            ingredientId = ingredientResult.rows[0].id;
        }

        // 3. teeb recipe ID
        const recipeResult = await db.query(`SELECT id FROM recipe WHERE recipename = $1;`, [recipename]);

        if (recipeResult.rows.length === 0) {
            return res.status(400).json({ message: "Recipe does not exist" });
        }

        const recipeId = recipeResult.rows[0].id;

        // 4. lisab ingredientinrecipesse
        const result = await db.query(`INSERT INTO ingredientinrecipe (recipeid, ingredientid) VALUES ($1, $2)`, [recipeId, ingredientId]);

        return res.status(200).json({
            message: `${result.rowCount} row was added.`,
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
});


module.exports = router;
