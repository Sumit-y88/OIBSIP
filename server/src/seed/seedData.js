const INVENTORY_SEED = [
  // Bases (5)
  { category: 'base', name: 'Classic Hand-Tossed', pricePaise: 12000, quantity: 100, lowStockThreshold: 20 },
  { category: 'base', name: 'Thin Crust', pricePaise: 11000, quantity: 100, lowStockThreshold: 20 },
  { category: 'base', name: 'Cheese Burst', pricePaise: 17000, quantity: 100, lowStockThreshold: 20 },
  { category: 'base', name: 'Whole Wheat', pricePaise: 13000, quantity: 100, lowStockThreshold: 20 },
  { category: 'base', name: 'Gluten-Free', pricePaise: 16000, quantity: 100, lowStockThreshold: 20 },

  // Sauces (5)
  { category: 'sauce', name: 'Classic Marinara', pricePaise: 2000, quantity: 100, lowStockThreshold: 20 },
  { category: 'sauce', name: 'Spicy Arrabbiata', pricePaise: 2500, quantity: 100, lowStockThreshold: 20 },
  { category: 'sauce', name: 'Creamy Alfredo', pricePaise: 3000, quantity: 100, lowStockThreshold: 20 },
  { category: 'sauce', name: 'Basil Pesto', pricePaise: 3500, quantity: 100, lowStockThreshold: 20 },
  { category: 'sauce', name: 'Smoky BBQ', pricePaise: 3000, quantity: 100, lowStockThreshold: 20 },

  // Cheeses (4)
  { category: 'cheese', name: 'Mozzarella', pricePaise: 5000, quantity: 100, lowStockThreshold: 20 },
  { category: 'cheese', name: 'Cheddar', pricePaise: 5500, quantity: 100, lowStockThreshold: 20 },
  { category: 'cheese', name: 'Parmesan', pricePaise: 6500, quantity: 100, lowStockThreshold: 20 },
  { category: 'cheese', name: 'Vegan Cashew', pricePaise: 7000, quantity: 100, lowStockThreshold: 20 },

  // Vegetables (8)
  { category: 'vegetable', name: 'Onion', pricePaise: 1000, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Capsicum', pricePaise: 1500, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Tomato', pricePaise: 1000, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Mushroom', pricePaise: 2500, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Sweet Corn', pricePaise: 2000, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Black Olives', pricePaise: 2500, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Jalapeño', pricePaise: 2000, quantity: 80, lowStockThreshold: 15 },
  { category: 'vegetable', name: 'Baby Spinach', pricePaise: 1500, quantity: 80, lowStockThreshold: 15 },
];

const VARIETY_SEED = [
  {
    name: 'Margherita',
    description: 'Timeless classic with hand-tossed crust, marinara, mozzarella, and fresh tomato.',
    base: 'Classic Hand-Tossed',
    sauce: 'Classic Marinara',
    cheese: 'Mozzarella',
    vegetables: ['Tomato'],
  },
  {
    name: 'Farmhouse',
    description: 'Loaded garden harvest with onion, capsicum, mushroom, and tomato.',
    base: 'Classic Hand-Tossed',
    sauce: 'Classic Marinara',
    cheese: 'Mozzarella',
    vegetables: ['Onion', 'Capsicum', 'Mushroom', 'Tomato'],
  },
  {
    name: 'Veggie Paradise',
    description: 'Crispy thin crust topped with capsicum, sweet corn, and black olives.',
    base: 'Thin Crust',
    sauce: 'Classic Marinara',
    cheese: 'Mozzarella',
    vegetables: ['Capsicum', 'Sweet Corn', 'Black Olives'],
  },
  {
    name: 'Mexican Green Wave',
    description: 'Fiery arrabbiata, sharp cheddar, jalapeño, onion, and capsicum on thin crust.',
    base: 'Thin Crust',
    sauce: 'Spicy Arrabbiata',
    cheese: 'Cheddar',
    vegetables: ['Jalapeño', 'Onion', 'Capsicum'],
  },
  {
    name: 'Cheese Burst Supreme',
    description: 'Indulgent cheese burst crust with creamy alfredo, mozzarella, mushroom, and sweet corn.',
    base: 'Cheese Burst',
    sauce: 'Creamy Alfredo',
    cheese: 'Mozzarella',
    vegetables: ['Mushroom', 'Sweet Corn'],
  },
  {
    name: 'Pesto Garden',
    description: 'Wholesome whole wheat crust with basil pesto, parmesan, baby spinach, olives, and tomato.',
    base: 'Whole Wheat',
    sauce: 'Basil Pesto',
    cheese: 'Parmesan',
    vegetables: ['Baby Spinach', 'Black Olives', 'Tomato'],
  },
];

module.exports = {
  INVENTORY_SEED,
  VARIETY_SEED,
};
