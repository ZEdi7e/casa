import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

function App() {
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('warehouse_products');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [racks, setRacks] = useState(() => {
    const saved = localStorage.getItem('warehouse_racks');
    return saved ? JSON.parse(saved) : ['A-1', 'A-2', 'B-1', 'B-2'];
  });
  
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [newProduct, setNewProduct] = useState({ 
    barcode: '', 
    name: '', 
    rack: '', 
    quantity: 1, 
    price: '',
    purchasePrice: '' 
  });
  const [newRack, setNewRack] = useState('');
  const [activeTab, setActiveTab] = useState('main');
  
  // Состояния для чека
  const [receipt, setReceipt] = useState(() => {
    const saved = localStorage.getItem('current_receipt');
    return saved ? JSON.parse(saved) : [];
  });
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('percent');
  const [receiptBarcode, setReceiptBarcode] = useState('');
  
  // Состояние для редактирования цены продажи
  const [editingPrice, setEditingPrice] = useState(null);
  const [newPrice, setNewPrice] = useState('');
  
  // Состояние для редактирования цены закупки
  const [editingPurchasePrice, setEditingPurchasePrice] = useState(null);
  const [newPurchasePrice, setNewPurchasePrice] = useState('');
  
  // Состояние для редактирования цены в чеке
  const [editingReceiptPrice, setEditingReceiptPrice] = useState(null);
  const [newReceiptPrice, setNewReceiptPrice] = useState('');
  
  // Состояние для быстрого добавления товара
  const [quickAddProduct, setQuickAddProduct] = useState(null);
  
  // История чеков
  const [receiptHistory, setReceiptHistory] = useState(() => {
    const saved = localStorage.getItem('receipt_history');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Состояния для просмотра и редактирования чека из истории
  const [viewingReceipt, setViewingReceipt] = useState(null);
  const [editingHistoryItem, setEditingHistoryItem] = useState(null);
  const [editingHistoryPrice, setEditingHistoryPrice] = useState('');
  const [editingHistoryQuantity, setEditingHistoryQuantity] = useState(1);
  
  // Состояние для скрытия/отображения финансов
  const [showFinance, setShowFinance] = useState(false);
  
  // Состояние для поиска в инвентаризации
  const [inventorySearch, setInventorySearch] = useState('');
  
  // Сохраняем данные в localStorage
  useEffect(() => {
    localStorage.setItem('warehouse_products', JSON.stringify(products));
  }, [products]);
  
  useEffect(() => {
    localStorage.setItem('warehouse_racks', JSON.stringify(racks));
  }, [racks]);
  
  useEffect(() => {
    localStorage.setItem('current_receipt', JSON.stringify(receipt));
  }, [receipt]);
  
  useEffect(() => {
    localStorage.setItem('receipt_history', JSON.stringify(receiptHistory));
  }, [receiptHistory]);
  
  // Обработчик сканирования штрихкода
  const handleBarcodeScan = useCallback((barcode) => {
    if (!barcode || barcode.trim() === '') return;
    
    const product = products.find(p => p.barcode === barcode);
    if (product) {
      setScanResult({
        found: true,
        product: product,
        message: `✅ ${product.name}`,
        details: {
          rack: product.rack,
          quantity: product.quantity,
          price: product.price,
          purchasePrice: product.purchasePrice,
          total: product.price ? (product.price * product.quantity).toFixed(2) : null
        }
      });
    } else {
      setScanResult({
        found: false,
        message: '❌ Товар не найден в базе данных'
      });
    }
    setScannedBarcode('');
  }, [products]);
  
  // Обработчик сканирования для чека
  const handleReceiptScan = useCallback((barcode) => {
    if (!barcode || barcode.trim() === '') return;
    
    const product = products.find(p => p.barcode === barcode);
    if (product) {
      if (product.quantity > 0) {
        const existingItem = receipt.find(item => item.barcode === barcode);
        if (existingItem) {
          setReceipt(receipt.map(item => 
            item.barcode === barcode 
              ? { ...item, receiptQuantity: item.receiptQuantity + 1 }
              : item
          ));
        } else {
          setReceipt([...receipt, {
            ...product,
            receiptQuantity: 1,
            originalPrice: product.price,
            receiptPrice: product.price
          }]);
        }
      } else {
        alert('Товар отсутствует на складе!');
      }
    } else {
      setQuickAddProduct({ barcode });
    }
    setReceiptBarcode('');
  }, [products, receipt]);
  
  // Функция быстрого добавления товара
  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickAddProduct.barcode || !quickAddProduct.name) return;
    
    const newProductData = {
      barcode: quickAddProduct.barcode,
      name: quickAddProduct.name,
      rack: quickAddProduct.rack || 'Без стеллажа',
      quantity: 0,
      price: parseFloat(quickAddProduct.price) || 0,
      purchasePrice: parseFloat(quickAddProduct.purchasePrice) || 0,
      addedDate: new Date().toISOString()
    };
    
    setProducts([...products, newProductData]);
    
    setReceipt([...receipt, {
      ...newProductData,
      receiptQuantity: 1,
      originalPrice: newProductData.price,
      receiptPrice: newProductData.price
    }]);
    
    setQuickAddProduct(null);
  };
  
  // Автоматический захват сканера штрихкодов
  useEffect(() => {
    let buffer = '';
    let timer;
    
    const handleKeyPress = (e) => {
      if (quickAddProduct || viewingReceipt) return;
      
      if (activeTab === 'inventory' || activeTab === 'main') {
        if (e.key === 'Enter') {
          if (buffer.length > 0) {
            handleBarcodeScan(buffer);
            buffer = '';
          }
          return;
        }
        buffer += e.key;
      } else if (activeTab === 'receipt') {
        if (e.key === 'Enter') {
          if (buffer.length > 0) {
            handleReceiptScan(buffer);
            buffer = '';
          }
          return;
        }
        buffer += e.key;
      }
      
      clearTimeout(timer);
      timer = setTimeout(() => {
        buffer = '';
      }, 100);
    };
    
    window.addEventListener('keypress', handleKeyPress);
    return () => {
      window.removeEventListener('keypress', handleKeyPress);
      clearTimeout(timer);
    };
  }, [handleBarcodeScan, handleReceiptScan, activeTab, quickAddProduct, viewingReceipt]);
  
  // Добавление нового товара
  const addProduct = (e) => {
    e.preventDefault();
    if (!newProduct.barcode || !newProduct.name || !newProduct.rack) return;
    
    const product = {
      barcode: newProduct.barcode,
      name: newProduct.name,
      rack: newProduct.rack,
      quantity: parseInt(newProduct.quantity) || 1,
      price: newProduct.price ? parseFloat(newProduct.price) : null,
      purchasePrice: newProduct.purchasePrice ? parseFloat(newProduct.purchasePrice) : null,
      addedDate: new Date().toISOString()
    };
    
    const existingProduct = products.find(p => p.barcode === newProduct.barcode);
    if (existingProduct) {
      setProducts(products.map(p => 
        p.barcode === newProduct.barcode 
          ? { 
              ...p, 
              quantity: p.quantity + (parseInt(newProduct.quantity) || 1),
              price: newProduct.price ? parseFloat(newProduct.price) : p.price,
              purchasePrice: newProduct.purchasePrice ? parseFloat(newProduct.purchasePrice) : p.purchasePrice
            }
          : p
      ));
    } else {
      setProducts([...products, product]);
    }
    
    setNewProduct({ barcode: '', name: '', rack: '', quantity: 1, price: '', purchasePrice: '' });
  };
  
  // Добавление нового стеллажа
  const addRack = () => {
    if (!newRack.trim()) return;
    if (racks.includes(newRack.trim())) {
      alert('Такой стеллаж уже существует');
      return;
    }
    setRacks([...racks, newRack.trim()]);
    setNewRack('');
  };
  

const removeRack = (rack) => {
  const rackProducts = products.filter(p => p.rack === rack);
  if (rackProducts.length > 0) {
    if (window.confirm(`Удалить стеллаж ${rack}? Все товары на этом стеллаже (${rackProducts.length} шт.) будут удалены!`)) {
      setRacks(racks.filter(r => r !== rack));
      setProducts(products.filter(p => p.rack !== rack));
    }
  } else {
    if (window.confirm(`Удалить пустой стеллаж ${rack}?`)) {
      setRacks(racks.filter(r => r !== rack));
    }
  }
};
  
  // Удаление товара
  const removeProduct = (barcode) => {
    if (window.confirm('Удалить товар?')) {
      setProducts(products.filter(p => p.barcode !== barcode));
    }
  };
  
  // Обновление количества товара
  const updateQuantity = (barcode, delta) => {
    setProducts(products.map(p => {
      if (p.barcode === barcode) {
        const newQuantity = p.quantity + delta;
        return newQuantity > 0 ? { ...p, quantity: newQuantity } : p;
      }
      return p;
    }));
  };
  
  // Функция для начала редактирования цены продажи
  const startEditingPrice = (product) => {
    setEditingPrice(product.barcode);
    setNewPrice(product.price || '');
  };
  
  // Функция для сохранения новой цены продажи
  const savePrice = (barcode) => {
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) {
      alert('Введите корректную цену');
      return;
    }
    
    setProducts(products.map(p => 
      p.barcode === barcode 
        ? { ...p, price: price }
        : p
    ));
    
    setEditingPrice(null);
    setNewPrice('');
  };
  
  // Функция для начала редактирования цены закупки
  const startEditingPurchasePrice = (product) => {
    setEditingPurchasePrice(product.barcode);
    setNewPurchasePrice(product.purchasePrice || '');
  };
  
  // Функция для сохранения новой цены закупки
  const savePurchasePrice = (barcode) => {
    const price = parseFloat(newPurchasePrice);
    if (isNaN(price) || price < 0) {
      alert('Введите корректную цену закупки');
      return;
    }
    
    setProducts(products.map(p => 
      p.barcode === barcode 
        ? { ...p, purchasePrice: price }
        : p
    ));
    
    setEditingPurchasePrice(null);
    setNewPurchasePrice('');
  };
  
  // Функция для отмены редактирования
  const cancelEditing = () => {
    setEditingPrice(null);
    setNewPrice('');
  };
  
  const cancelPurchaseEditing = () => {
    setEditingPurchasePrice(null);
    setNewPurchasePrice('');
  };
  
  // Функции для работы с чеком
  const removeFromReceipt = (barcode) => {
    setReceipt(receipt.filter(item => item.barcode !== barcode));
  };
  
  const updateReceiptQuantity = (barcode, delta) => {
    setReceipt(receipt.map(item => {
      if (item.barcode === barcode) {
        const newQuantity = item.receiptQuantity + delta;
        return newQuantity > 0 ? { ...item, receiptQuantity: newQuantity } : item;
      }
      return item;
    }).filter(item => item.receiptQuantity > 0));
  };
  
  // Редактирование цены в чеке
  const startEditingReceiptPrice = (barcode) => {
    const item = receipt.find(i => i.barcode === barcode);
    setEditingReceiptPrice(barcode);
    setNewReceiptPrice(item.receiptPrice || item.price);
  };
  
  const saveReceiptPrice = (barcode) => {
    const price = parseFloat(newReceiptPrice);
    if (isNaN(price) || price < 0) {
      alert('Введите корректную цену');
      return;
    }
    
    setReceipt(receipt.map(item => 
      item.barcode === barcode 
        ? { ...item, receiptPrice: price }
        : item
    ));
    
    setEditingReceiptPrice(null);
    setNewReceiptPrice('');
  };
  
  const calculateSubtotal = () => {
    return receipt.reduce((sum, item) => {
      return sum + ((item.receiptPrice || item.price) * item.receiptQuantity);
    }, 0);
  };
  
  const calculateDiscount = () => {
    const subtotal = calculateSubtotal();
    if (discountType === 'percent') {
      return (subtotal * discount) / 100;
    } else {
      return Math.min(discount, subtotal);
    }
  };
  
  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discountAmount = calculateDiscount();
    return Math.max(0, subtotal - discountAmount);
  };
  
  const completePurchase = () => {
    if (receipt.length === 0) {
      alert('Чек пуст!');
      return;
    }
    
    const receiptRecord = {
      id: Date.now(),
      date: new Date().toISOString(),
      items: receipt.map(item => ({
        ...item,
        finalPrice: item.receiptPrice || item.price
      })),
      subtotal: calculateSubtotal(),
      discount: calculateDiscount(),
      discountPercent: discountType === 'percent' ? discount : null,
      discountType: discountType,
      total: calculateTotal(),
      profit: receipt.reduce((sum, item) => {
        const revenue = (item.receiptPrice || item.price) * item.receiptQuantity;
        const cost = (item.purchasePrice || 0) * item.receiptQuantity;
        return sum + (revenue - cost);
      }, 0) - calculateDiscount()
    };
    
    setReceiptHistory([receiptRecord, ...receiptHistory]);
    
    setProducts(products.map(product => {
      const receiptItem = receipt.find(item => item.barcode === product.barcode);
      if (receiptItem) {
        return {
          ...product,
          quantity: Math.max(0, product.quantity - receiptItem.receiptQuantity)
        };
      }
      return product;
    }));
    
    printReceipt(receiptRecord);
    
    setReceipt([]);
    setDiscount(0);
    setDiscountType('percent');
  };
  
  // Функции для просмотра и редактирования чека из истории
  const viewReceiptDetails = (receipt) => {
    setViewingReceipt(receipt);
    setEditingHistoryItem(null);
  };
  
  const closeReceiptView = () => {
    setViewingReceipt(null);
    setEditingHistoryItem(null);
  };
  
  const startEditingHistoryItem = (item) => {
    setEditingHistoryItem(item.barcode);
    setEditingHistoryPrice(item.finalPrice || item.price);
    setEditingHistoryQuantity(item.receiptQuantity);
  };
  
  const saveHistoryItem = () => {
    const price = parseFloat(editingHistoryPrice);
    const quantity = parseInt(editingHistoryQuantity);
    
    if (isNaN(price) || price < 0) {
      alert('Введите корректную цену');
      return;
    }
    
    if (isNaN(quantity) || quantity < 1) {
      alert('Введите корректное количество');
      return;
    }
    
    const updatedItems = viewingReceipt.items.map(item => 
      item.barcode === editingHistoryItem 
        ? { ...item, finalPrice: price, receiptQuantity: quantity }
        : item
    );
    
    const newSubtotal = updatedItems.reduce((sum, item) => {
      return sum + (item.finalPrice * item.receiptQuantity);
    }, 0);
    
    const newDiscount = viewingReceipt.discountType === 'percent' 
      ? (newSubtotal * (viewingReceipt.discountPercent || 0)) / 100 
      : Math.min(viewingReceipt.discount || 0, newSubtotal);
    
    const newTotal = Math.max(0, newSubtotal - newDiscount);
    
    const newProfit = updatedItems.reduce((sum, item) => {
      const revenue = item.finalPrice * item.receiptQuantity;
      const cost = (item.purchasePrice || 0) * item.receiptQuantity;
      return sum + (revenue - cost);
    }, 0) - newDiscount;
    
    const updatedReceipt = {
      ...viewingReceipt,
      items: updatedItems,
      subtotal: newSubtotal,
      discount: newDiscount,
      total: newTotal,
      profit: newProfit
    };
    
    setViewingReceipt(updatedReceipt);
    
    setReceiptHistory(receiptHistory.map(r => 
      r.id === updatedReceipt.id ? updatedReceipt : r
    ));
    
    setEditingHistoryItem(null);
  };
  
  // Функция удаления чека из истории
  const deleteReceipt = (id) => {
    if (window.confirm('Удалить этот чек из истории?')) {
      setReceiptHistory(receiptHistory.filter(r => r.id !== id));
    }
  };
  
  // Функция для преобразования числа в текст
  const numberToWords = (number) => {
    const units = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
    const teens = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
    const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
    
    const getRubles = (num) => {
      const lastDigit = num % 10;
      const lastTwo = num % 100;
      if (lastTwo >= 11 && lastTwo <= 19) return 'рублей';
      if (lastDigit === 1) return 'рубль';
      if (lastDigit >= 2 && lastDigit <= 4) return 'рубля';
      return 'рублей';
    };
    
    const getKopecks = (num) => {
      const lastDigit = num % 10;
      const lastTwo = num % 100;
      if (lastTwo >= 11 && lastTwo <= 19) return 'копеек';
      if (lastDigit === 1) return 'копейка';
      if (lastDigit >= 2 && lastDigit <= 4) return 'копейки';
      return 'копеек';
    };
    
    const convertChunk = (num) => {
      let result = '';
      if (num >= 100) {
        result += hundreds[Math.floor(num / 100)] + ' ';
        num %= 100;
      }
      if (num >= 20) {
        result += tens[Math.floor(num / 10)] + ' ';
        num %= 10;
      }
      if (num >= 10) {
        result += teens[num - 10] + ' ';
        return result.trim();
      }
      if (num > 0) {
        result += units[num] + ' ';
      }
      return result.trim();
    };
    
    const rubles = Math.floor(number);
    const kopecks = Math.round((number - rubles) * 100);
    
    let result = '';
    
    if (rubles === 0) {
      result = 'ноль рублей';
    } else {
      const billions = Math.floor(rubles / 1000000000);
      const millions = Math.floor((rubles % 1000000000) / 1000000);
      const thousands = Math.floor((rubles % 1000000) / 1000);
      const remainder = rubles % 1000;
      
      if (billions > 0) {
        result += convertChunk(billions) + ' миллиард' + (billions % 10 === 1 && billions % 100 !== 11 ? '' : billions % 10 >= 2 && billions % 10 <= 4 && (billions % 100 < 10 || billions % 100 >= 20) ? 'а' : 'ов') + ' ';
      }
      if (millions > 0) {
        result += convertChunk(millions) + ' миллион' + (millions % 10 === 1 && millions % 100 !== 11 ? '' : millions % 10 >= 2 && millions % 10 <= 4 && (millions % 100 < 10 || millions % 100 >= 20) ? 'а' : 'ов') + ' ';
      }
      if (thousands > 0) {
        const thousandsText = convertChunk(thousands);
        result += thousandsText.replace('один', 'одна').replace('два', 'две') + ' тысяч' + (thousands % 10 === 1 && thousands % 100 !== 11 ? 'а' : thousands % 10 >= 2 && thousands % 10 <= 4 && (thousands % 100 < 10 || thousands % 100 >= 20) ? 'и' : '') + ' ';
      }
      if (remainder > 0) {
        result += convertChunk(remainder) + ' ';
      }
      
      result += getRubles(rubles);
    }
    
    if (kopecks > 0) {
      result += ' ' + kopecks + ' ' + getKopecks(kopecks);
    }
    
    return result.charAt(0).toUpperCase() + result.slice(1);
  };
  
  const printReceipt = (receiptRecord) => {
    const printWindow = window.open('', '_blank');
    const date = new Date(receiptRecord.date).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const itemsPerPage = 20;
    const pages = Math.ceil(receiptRecord.items.length / itemsPerPage);
    
    const generateItemsTable = (items) => {
      return items.map((item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${item.name}</td>
          <td class="text-center">${item.receiptQuantity}</td>
          <td class="text-right">${formatPrice(item.finalPrice)}</td>
          <td class="text-right">${formatPrice(item.finalPrice * item.receiptQuantity)}</td>
        </tr>
      `).join('');
    };
    
    let allPages = '';
    for (let i = 0; i < pages; i++) {
      const pageItems = receiptRecord.items.slice(i * itemsPerPage, (i + 1) * itemsPerPage);
      const isLastPage = i === pages - 1;
      
      allPages += `
        <div class="page">
          <div class="header">
            <div class="company-info">
              <h1>ИНСТРУМЕНТАРИЙ</h1>
              <p class="receipt-number">Товарный чек №${receiptRecord.id}</p>
            </div>
            <div class="receipt-info">
              <p><strong>Дата:</strong> ${date}</p>
              <p><strong>Продавец:</strong> _______________</p>
            </div>
          </div>
          
          <table class="items-table">
            <thead>
              <tr>
                <th width="5%">№</th>
                <th width="40%">Наименование товара</th>
                <th width="10%">Кол-во</th>
                <th width="20%">Цена</th>
                <th width="25%">Сумма</th>
              </tr>
            </thead>
            <tbody>
              ${generateItemsTable(pageItems)}
            </tbody>
          </table>
          
          ${isLastPage ? `
          <div class="totals-section">
            <table class="totals-table">
              <tr>
                <td class="totals-label">Сумма без скидки:</td>
                <td class="totals-value">${formatPrice(receiptRecord.subtotal)}</td>
              </tr>
              ${receiptRecord.discount > 0 ? `
              <tr>
                <td class="totals-label">Скидка ${receiptRecord.discountType === 'percent' ? `(${receiptRecord.discountPercent}%)` : ''}:</td>
                <td class="totals-value discount">-${formatPrice(receiptRecord.discount)}</td>
              </tr>
              ` : ''}
              <tr class="total-row">
                <td class="totals-label">ИТОГО К ОПЛАТЕ:</td>
                <td class="totals-value total">${formatPrice(receiptRecord.total)}</td>
              </tr>
            </table>
            
            <div class="amount-in-words">
              <p><strong>Сумма прописью:</strong> ${numberToWords(receiptRecord.total)}</p>
            </div>
          </div>
          
          <div class="signatures">
            <div class="signature-block">
              <p>Продавец: _______________</p>
              <p class="signature-name">(подпись, ФИО)</p>
            </div>
            <div class="signature-block">
              <p>Покупатель: _______________</p>
              <p class="signature-name">(подпись, ФИО)</p>
            </div>
          </div>
          
          <div class="footer">
            <p>Спасибо за покупку!</p>
            <p>Товар обмену и возврату не подлежит</p>
          </div>
          ` : ''}
          
          ${pages > 1 ? `<div class="page-number">Страница ${i + 1} из ${pages}</div>` : ''}
        </div>
      `;
    }
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Товарный чек №${receiptRecord.id} - ИНСТРУМЕНТАРИЙ</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          @page { size: A4; margin: 15mm; }
          body { font-family: 'Montserrat', 'Arial', sans-serif; font-size: 12pt; color: #333; line-height: 1.6; }
          .page { background: white; padding: 0; page-break-after: always; }
          .page:last-child { page-break-after: avoid; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #333; }
          .company-info h1 { font-size: 24pt; color: #000; margin-bottom: 5px; letter-spacing: 2px; }
          .receipt-number { font-size: 14pt; color: #666; }
          .receipt-info { text-align: right; }
          .receipt-info p { margin-bottom: 5px; }
          .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          .items-table thead { background: #f5f5f5; }
          .items-table th { padding: 12px 8px; text-align: left; font-weight: 600; font-size: 11pt; border-bottom: 2px solid #333; border-top: 2px solid #333; text-transform: uppercase; letter-spacing: 0.5px; }
          .items-table td { padding: 10px 8px; border-bottom: 1px solid #ddd; font-size: 11pt; }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .totals-section { margin-top: 30px; border-top: 2px solid #333; padding-top: 20px; }
          .totals-table { width: 100%; max-width: 400px; margin-left: auto; }
          .totals-table td { padding: 8px 0; font-size: 12pt; }
          .totals-label { text-align: right; padding-right: 20px; color: #666; }
          .totals-value { text-align: right; font-weight: 600; min-width: 150px; }
          .totals-value.discount { color: #dc3545; }
          .total-row td { font-size: 16pt; font-weight: 700; border-top: 2px solid #333; padding-top: 15px; color: #000; }
          .amount-in-words { margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 5px; font-size: 11pt; }
          .signatures { display: flex; justify-content: space-between; margin-top: 50px; padding-top: 30px; }
          .signature-block { text-align: center; width: 45%; }
          .signature-block p { margin-bottom: 5px; }
          .signature-name { font-size: 10pt; color: #666; }
          .footer { text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 10pt; }
          .footer p { margin-bottom: 5px; }
          .page-number { text-align: center; margin-top: 20px; color: #999; font-size: 10pt; }
          @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } .page { box-shadow: none; margin: 0; padding: 0; } button { display: none; } }
          @media screen { body { background: #e8e8e8; padding: 20px; } .page { max-width: 210mm; margin: 0 auto 20px; padding: 15mm; background: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1); } .print-button { display: block; margin: 20px auto; padding: 10px 30px; background: #2d3436; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 14pt; font-family: 'Montserrat', 'Arial', sans-serif; } }
        </style>
      </head>
      <body>
        ${allPages}
        <button class="print-button" onclick="window.print()">🖨️ Распечатать чек</button>
      </body>
      </html>
    `);
    printWindow.document.close();
  };
  
  // Расчет прибыли за сегодня
  const getTodayProfit = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return receiptHistory
      .filter(record => new Date(record.date) >= today)
      .reduce((sum, record) => sum + (record.profit || 0), 0);
  };
  
  // Расчет общей выручки за сегодня
  const getTodayRevenue = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return receiptHistory
      .filter(record => new Date(record.date) >= today)
      .reduce((sum, record) => sum + record.total, 0);
  };
  
  // Форматирование цены
  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 2
    }).format(price);
  };
  
  // Фильтрация товаров для поиска
  const filteredProducts = products.filter(product => {
    if (!inventorySearch) return true;
    const search = inventorySearch.toLowerCase();
    return (
      product.name.toLowerCase().includes(search) ||
      product.barcode.toLowerCase().includes(search) ||
      product.rack.toLowerCase().includes(search)
    );
  });
  
  return (
    <div className="warehouse-app">
      <header>
        <h1>🔧 ИНСТРУМЕНТАРИЙ</h1>
        <div className="tab-navigation">
          <button 
            className={activeTab === 'main' ? 'active' : ''} 
            onClick={() => setActiveTab('main')}
          >
            🏠 Главная
          </button>
          <button 
            className={activeTab === 'receipt' ? 'active' : ''} 
            onClick={() => setActiveTab('receipt')}
          >
            🧾 Чек
          </button>
          <button 
            className={activeTab === 'inventory' ? 'active' : ''} 
            onClick={() => setActiveTab('inventory')}
          >
            📋 Инвентаризация
          </button>
          <button 
            className={activeTab === 'racks' ? 'active' : ''} 
            onClick={() => setActiveTab('racks')}
          >
            🏗️ Стеллажи
          </button>
          <button 
            className={activeTab === 'add' ? 'active' : ''} 
            onClick={() => setActiveTab('add')}
          >
            ➕ Добавить товар
          </button>
          <button 
            className={activeTab === 'history' ? 'active' : ''} 
            onClick={() => setActiveTab('history')}
          >
            📊 История
          </button>
        </div>
      </header>
      
      <main>
        {/* Модальное окно быстрого добавления товара */}
        {quickAddProduct && (
          <div className="modal-overlay">
            <div className="modal">
              <h3>Товар не найден в базе</h3>
              <p>Штрихкод: <strong>{quickAddProduct.barcode}</strong></p>
              <form onSubmit={handleQuickAdd}>
                <div className="form-group">
                  <label>Название товара *</label>
                  <input
                    type="text"
                    value={quickAddProduct.name || ''}
                    onChange={(e) => setQuickAddProduct({...quickAddProduct, name: e.target.value})}
                    placeholder="Введите название"
                    required
                    autoFocus
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Цена продажи</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={quickAddProduct.price || ''}
                      onChange={(e) => setQuickAddProduct({...quickAddProduct, price: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="form-group">
                    <label>Цена закупки</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={quickAddProduct.purchasePrice || ''}
                      onChange={(e) => setQuickAddProduct({...quickAddProduct, purchasePrice: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Стеллаж</label>
                  <select
                    value={quickAddProduct.rack || ''}
                    onChange={(e) => setQuickAddProduct({...quickAddProduct, rack: e.target.value})}
                  >
                    <option value="">Выберите стеллаж</option>
                    {racks.map(rack => (
                      <option key={rack} value={rack}>{rack}</option>
                    ))}
                  </select>
                </div>
                <div className="modal-actions">
                  <button type="submit" className="btn-primary">
                    Добавить в базу и в чек
                  </button>
                  <button 
                    type="button" 
                    className="btn-cancel-modal"
                    onClick={() => setQuickAddProduct(null)}
                  >
                    Отмена
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        
        {/* Модальное окно просмотра чека из истории */}
        {viewingReceipt && (
          <div className="modal-overlay">
            <div className="modal modal-large">
              <div className="modal-header">
                <h3>Чек №{viewingReceipt.id}</h3>
                <button className="btn-close" onClick={closeReceiptView}>✕</button>
              </div>
              <div className="modal-body">
                <p><strong>Дата:</strong> {new Date(viewingReceipt.date).toLocaleString('ru-RU')}</p>
                <table>
                  <thead>
                    <tr>
                      <th>Товар</th>
                      <th>Цена</th>
                      <th>Кол-во</th>
                      <th>Сумма</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingReceipt.items.map(item => (
                      <tr key={item.barcode}>
                        <td>{item.name}</td>
                        <td>
                          {editingHistoryItem === item.barcode ? (
                            <div className="price-edit">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editingHistoryPrice}
                                onChange={(e) => setEditingHistoryPrice(e.target.value)}
                                className="price-input"
                                autoFocus
                              />
                            </div>
                          ) : (
                            formatPrice(item.finalPrice || item.price)
                          )}
                        </td>
                        <td>
                          {editingHistoryItem === item.barcode ? (
                            <div className="price-edit">
                              <input
                                type="number"
                                min="1"
                                value={editingHistoryQuantity}
                                onChange={(e) => setEditingHistoryQuantity(e.target.value)}
                                className="price-input"
                              />
                            </div>
                          ) : (
                            item.receiptQuantity
                          )}
                        </td>
                        <td>{formatPrice((item.finalPrice || item.price) * item.receiptQuantity)}</td>
                        <td>
                          {editingHistoryItem === item.barcode ? (
                            <div className="price-edit-actions">
                              <button className="btn-save" onClick={saveHistoryItem}>✓</button>
                              <button className="btn-cancel" onClick={() => setEditingHistoryItem(null)}>✕</button>
                            </div>
                          ) : (
                            <button 
                              className="btn-edit-price"
                              onClick={() => startEditingHistoryItem(item)}
                            >
                              ✎
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                <div className="receipt-summary-modal">
                  <div className="total-row">
                    <span>Сумма:</span>
                    <span>{formatPrice(viewingReceipt.subtotal)}</span>
                  </div>
                  {viewingReceipt.discount > 0 && (
                    <div className="total-row discount">
                      <span>Скидка:</span>
                      <span>-{formatPrice(viewingReceipt.discount)}</span>
                    </div>
                  )}
                  <div className="total-row final">
                    <span>ИТОГО:</span>
                    <span>{formatPrice(viewingReceipt.total)}</span>
                  </div>
                </div>
                
                <button 
                  className="btn-primary"
                  onClick={() => printReceipt(viewingReceipt)}
                >
                  🖨️ Печатать чек
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Главная страница */}
{activeTab === 'main' && (
  <div className="main-section">
    <h2>Все товары на складе</h2>
    
    <div className="main-stats">
      <div className="stat-card">
        <span className="stat-label">Всего товаров</span>
        <span className="stat-value">{products.length}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Всего единиц</span>
        <span className="stat-value">{products.reduce((sum, p) => sum + p.quantity, 0)}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Стеллажей</span>
        <span className="stat-value">{racks.length}</span>
      </div>
      <div className="stat-card">
        <span className="stat-label">Общая стоимость</span>
        <span className="stat-value small">
          {formatPrice(products.reduce((sum, p) => sum + (p.price ? p.price * p.quantity : 0), 0))}
        </span>
      </div>
    </div>
    
    <div className="products-grid">
      {products.length === 0 ? (
        <p className="empty-message">Нет товаров на складе</p>
      ) : (
        products.map(product => (
          <div key={product.barcode} className="product-card">
            <div className="product-card-header">
              <span className="product-name">{product.name}</span>
              <span className="product-barcode">{product.barcode}</span>
            </div>
            <div className="product-card-body">
              <div className="product-info-item">
                <span>Стеллаж:</span>
                <strong>{product.rack}</strong>
              </div>
              <div className="product-info-item">
                <span>Количество:</span>
                <strong>{product.quantity} шт.</strong>
              </div>
              <div className="product-info-item">
                <span>Цена:</span>
                <strong>{formatPrice(product.price)}</strong>
              </div>
              {product.purchasePrice && (
                <div className="product-info-item">
                  <span>Закупка:</span>
                  <strong>{formatPrice(product.purchasePrice)}</strong>
                </div>
              )}
              <button 
                className="btn-delete-product"
                onClick={() => removeProduct(product.barcode)}
                title="Удалить товар"
              >
                🗑 Удалить
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
)}
        
        {/* Секция товарного чека */}
        {activeTab === 'receipt' && (
          <div className="receipt-section">
            <h2>Товарный чек</h2>
            
            <div className="receipt-container">
              <div className="receipt-scan">
                <h3>Сканирование товаров</h3>
                <div className="scan-input">
                  <input
                    type="text"
                    value={receiptBarcode}
                    onChange={(e) => {
                      setReceiptBarcode(e.target.value);
                      if (e.target.value.length > 8) {
                        handleReceiptScan(e.target.value);
                      }
                    }}
                    placeholder="Отсканируйте товар для добавления в чек..."
                    autoFocus
                  />
                  <button onClick={() => handleReceiptScan(receiptBarcode)}>
                    Добавить
                  </button>
                </div>
              </div>
              
              <div className="receipt-items">
                <h3>Товары в чеке</h3>
                {receipt.length === 0 ? (
                  <p className="empty-message">Чек пуст. Отсканируйте товары.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Товар</th>
                        <th>Цена</th>
                        <th>Кол-во</th>
                        <th>Сумма</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {receipt.map(item => (
                        <tr key={item.barcode}>
                          <td>{item.name}</td>
                          <td>
                            {editingReceiptPrice === item.barcode ? (
                              <div className="price-edit">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={newReceiptPrice}
                                  onChange={(e) => setNewReceiptPrice(e.target.value)}
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') saveReceiptPrice(item.barcode);
                                    else if (e.key === 'Escape') setEditingReceiptPrice(null);
                                  }}
                                  autoFocus
                                  className="price-input"
                                />
                                <div className="price-edit-actions">
                                  <button className="btn-save" onClick={() => saveReceiptPrice(item.barcode)}>✓</button>
                                  <button className="btn-cancel" onClick={() => setEditingReceiptPrice(null)}>✕</button>
                                </div>
                              </div>
                            ) : (
                              <div className="price-display">
                                <span>{formatPrice(item.receiptPrice || item.price)}</span>
                                <button className="btn-edit-price" onClick={() => startEditingReceiptPrice(item.barcode)}>✎</button>
                              </div>
                            )}
                          </td>
                          <td>
                            <span className="quantity-control">
                              <button onClick={() => updateReceiptQuantity(item.barcode, -1)}>−</button>
                              <span className="quantity-value">{item.receiptQuantity}</span>
                              <button onClick={() => updateReceiptQuantity(item.barcode, 1)}>+</button>
                            </span>
                          </td>
                          <td>{formatPrice((item.receiptPrice || item.price) * item.receiptQuantity)}</td>
                          <td>
                            <button className="btn-danger-small" onClick={() => removeFromReceipt(item.barcode)}>🗑</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              
              <div className="receipt-summary">
                <div className="discount-section">
                  <h3>Скидка</h3>
                  <div className="discount-controls">
                    <div className="form-group">
                      <label>Тип скидки:</label>
                      <select value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
                        <option value="percent">Процент (%)</option>
                        <option value="fixed">Фиксированная (₽)</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Размер скидки:</label>
                      <input
                        type="number"
                        min="0"
                        max={discountType === 'percent' ? 100 : undefined}
                        value={discount}
                        onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                        placeholder={discountType === 'percent' ? '0' : '0.00'}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="totals-section">
                  <div className="total-row">
                    <span>Сумма без скидки:</span>
                    <span>{formatPrice(calculateSubtotal())}</span>
                  </div>
                  {calculateDiscount() > 0 && (
                    <div className="total-row discount">
                      <span>Скидка {discountType === 'percent' ? `(${discount}%)` : ''}:</span>
                      <span>-{formatPrice(calculateDiscount())}</span>
                    </div>
                  )}
                  <div className="total-row final">
                    <span>ИТОГО:</span>
                    <span>{formatPrice(calculateTotal())}</span>
                  </div>
                </div>
                
                <button 
                  className="btn-primary complete-purchase"
                  onClick={completePurchase}
                  disabled={receipt.length === 0}
                >
                  💳 Завершить покупку и распечатать чек
                </button>
                
                <button 
                  className="btn-clear"
                  onClick={() => {
                    if (window.confirm('Очистить чек?')) {
                      setReceipt([]);
                      setDiscount(0);
                      setDiscountType('percent');
                    }
                  }}
                  disabled={receipt.length === 0}
                >
                  🗑 Очистить чек
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Секция инвентаризации */}
        {activeTab === 'inventory' && (
          <div className="inventory-section">
            <h2>Инвентаризация</h2>
            
            <div className="scan-input">
              <input
                type="text"
                value={scannedBarcode}
                onChange={(e) => {
                  setScannedBarcode(e.target.value);
                  if (e.target.value.length > 8) {
                    handleBarcodeScan(e.target.value);
                  }
                }}
                placeholder="Отсканируйте штрихкод для поиска..."
                autoFocus
              />
              <button onClick={() => handleBarcodeScan(scannedBarcode)}>
                Поиск
              </button>
            </div>
            
            {scanResult && (
              <div className={`scan-result ${scanResult.found ? 'found' : 'not-found'}`}>
                <p className="scan-message">{scanResult.message}</p>
                {scanResult.found && scanResult.details && (
                  <div className="scan-details">
                    <div className="detail-row">
                      <span className="detail-label">Стеллаж:</span>
                      <span className="detail-value">{scanResult.details.rack}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">Количество:</span>
                      <span className="detail-value">{scanResult.details.quantity} шт.</span>
                    </div>
                    {scanResult.details.price && (
                      <div className="detail-row">
                        <span className="detail-label">Цена:</span>
                        <span className="detail-value">{formatPrice(scanResult.details.price)}</span>
                      </div>
                    )}
                    {scanResult.details.purchasePrice && (
                      <div className="detail-row">
                        <span className="detail-label">Закупка:</span>
                        <span className="detail-value">{formatPrice(scanResult.details.purchasePrice)}</span>
                      </div>
                    )}
                    <div className="product-actions">
                      <button 
                        className="btn-primary"
                        onClick={() => {
                          updateQuantity(scanResult.product.barcode, 1);
                          handleBarcodeScan(scanResult.product.barcode);
                        }}
                      >
                        ➕ Добавить единицу
                      </button>
                      <button 
                        className="btn-danger"
                        onClick={() => {
                          updateQuantity(scanResult.product.barcode, -1);
                          handleBarcodeScan(scanResult.product.barcode);
                        }}
                      >
                        ➖ Убрать единицу
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div className="inventory-info">
              <p>📦 Товаров: <strong>{products.length}</strong></p>
              <p>🏗️ Стеллажей: <strong>{racks.length}</strong></p>
              <p>📊 Всего единиц: <strong>{products.reduce((sum, p) => sum + p.quantity, 0)}</strong></p>
              <p>💰 Общая стоимость: <strong>
                {formatPrice(products.reduce((sum, p) => sum + (p.price ? p.price * p.quantity : 0), 0))}
              </strong></p>
            </div>
            
            <div className="search-filter">
              <input
                type="text"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                placeholder="🔍 Поиск по названию, штрихкоду или стеллажу..."
                className="search-input"
              />
            </div>
            
            {racks.map(rack => {
              const rackProducts = filteredProducts.filter(p => p.rack === rack);
              if (rackProducts.length === 0) return null;
              
              return (
                <div key={rack} className="rack-inventory">
                  <h3>
                    Стеллаж: {rack}
                    <span className="rack-summary">
                      {rackProducts.length} наим. • {rackProducts.reduce((sum, p) => sum + p.quantity, 0)} шт.
                    </span>
                  </h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Штрихкод</th>
                        <th>Название</th>
                        <th>Кол-во</th>
                        <th>Цена продажи</th>
                        <th>Цена закупки</th>
                        <th>Сумма</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rackProducts.map(product => (
                        <tr key={product.barcode}>
                          <td className="barcode-cell">{product.barcode}</td>
                          <td>{product.name}</td>
                          <td>
                            <span className="quantity-control">
                              <button onClick={() => updateQuantity(product.barcode, -1)}>−</button>
                              <span className="quantity-value">{product.quantity}</span>
                              <button onClick={() => updateQuantity(product.barcode, 1)}>+</button>
                            </span>
                          </td>
                          <td className="price-cell">
                            {editingPrice === product.barcode ? (
                              <div className="price-edit">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={newPrice}
                                  onChange={(e) => setNewPrice(e.target.value)}
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') savePrice(product.barcode);
                                    else if (e.key === 'Escape') cancelEditing();
                                  }}
                                  autoFocus
                                  className="price-input"
                                />
                                <div className="price-edit-actions">
                                  <button className="btn-save" onClick={() => savePrice(product.barcode)}>✓</button>
                                  <button className="btn-cancel" onClick={cancelEditing}>✕</button>
                                </div>
                              </div>
                            ) : (
                              <div className="price-display">
                                <span>{formatPrice(product.price)}</span>
                                <button className="btn-edit-price" onClick={() => startEditingPrice(product)}>✎</button>
                              </div>
                            )}
                          </td>
                          <td className="price-cell">
                            {editingPurchasePrice === product.barcode ? (
                              <div className="price-edit">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={newPurchasePrice}
                                  onChange={(e) => setNewPurchasePrice(e.target.value)}
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') savePurchasePrice(product.barcode);
                                    else if (e.key === 'Escape') cancelPurchaseEditing();
                                  }}
                                  autoFocus
                                  className="price-input"
                                />
                                <div className="price-edit-actions">
                                  <button className="btn-save" onClick={() => savePurchasePrice(product.barcode)}>✓</button>
                                  <button className="btn-cancel" onClick={cancelPurchaseEditing}>✕</button>
                                </div>
                              </div>
                            ) : (
                              <div className="price-display">
                                <span>{formatPrice(product.purchasePrice)}</span>
                                <button className="btn-edit-price" onClick={() => startEditingPurchasePrice(product)}>✎</button>
                              </div>
                            )}
                          </td>
                          <td className="total-cell">
                            {product.price ? formatPrice(product.price * product.quantity) : '—'}
                          </td>
                          <td>
                            <button className="btn-danger-small" onClick={() => removeProduct(product.barcode)}>🗑</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
            
            {filteredProducts.length === 0 && (
              <p className="empty-message">
                {inventorySearch ? 'Товары не найдены' : 'Нет товаров на складе'}
              </p>
            )}
          </div>
        )}
        
        {/* Секция стеллажей */}
        {activeTab === 'racks' && (
          <div className="racks-section">
            <h2>Управление стеллажами</h2>
            <div className="add-rack">
              <input
                type="text"
                value={newRack}
                onChange={(e) => setNewRack(e.target.value)}
                placeholder="Название стеллажа (например, C-3)"
                onKeyPress={(e) => e.key === 'Enter' && addRack()}
              />
              <button onClick={addRack} className="btn-primary">Добавить</button>
            </div>
            
            <div className="racks-list">
              <h3>Существующие стеллажи:</h3>
              {racks.length === 0 ? (
                <p className="empty-message">Нет добавленных стеллажей</p>
              ) : (
                <ul>
                  {racks.map(rack => {
                    const rackProducts = products.filter(p => p.rack === rack);
                    const totalItems = rackProducts.reduce((sum, p) => sum + p.quantity, 0);
                    const totalValue = rackProducts.reduce((sum, p) => {
                      return sum + (p.price ? p.price * p.quantity : 0);
                    }, 0);
                    
                    return (
                      <li key={rack} className="rack-item">
                        <div className="rack-info">
                          <span className="rack-name">{rack}</span>
                          <span className="rack-count">
                            {rackProducts.length} наим. • {totalItems} шт.
                          </span>
                          {totalValue > 0 && (
                            <span className="rack-value">
                              {formatPrice(totalValue)}
                            </span>
                          )}
                        </div>
                        <button 
                          className="btn-danger-small"
                          onClick={() => removeRack(rack)}
                        >
                          Удалить
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
        
        {/* Секция добавления товара */}
        {activeTab === 'add' && (
          <div className="add-section">
            <h2>Добавление нового товара</h2>
            <form onSubmit={addProduct}>
              <div className="form-group">
                <label>Штрихкод *</label>
                <input
                  type="text"
                  value={newProduct.barcode}
                  onChange={(e) => setNewProduct({...newProduct, barcode: e.target.value})}
                  placeholder="Введите или отсканируйте штрихкод"
                  required
                />
              </div>
              <div className="form-group">
                <label>Название товара *</label>
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                  placeholder="Введите название товара"
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Количество</label>
                  <input
                    type="number"
                    min="1"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({...newProduct, quantity: e.target.value})}
                    placeholder="1"
                  />
                </div>
                <div className="form-group">
                  <label>Цена продажи (₽)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Цена закупки (₽)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newProduct.purchasePrice}
                  onChange={(e) => setNewProduct({...newProduct, purchasePrice: e.target.value})}
                  placeholder="0.00"
                />
              </div>
              <div className="form-group">
                <label>Стеллаж *</label>
                <select
                  value={newProduct.rack}
                  onChange={(e) => setNewProduct({...newProduct, rack: e.target.value})}
                  required
                >
                  <option value="">Выберите стеллаж</option>
                  {racks.map(rack => (
                    <option key={rack} value={rack}>{rack}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary">Добавить товар</button>
            </form>
          </div>
        )}
        
        {/* Секция истории чеков */}
        {activeTab === 'history' && (
          <div className="history-section">
            <h2>История продаж</h2>
            
            <div className="daily-stats">
              <div className="stat-card">
                <span className="stat-label">
                  Выручка за сегодня
                  <button 
                    className="btn-toggle-visibility"
                    onClick={() => setShowFinance(!showFinance)}
                    title={showFinance ? 'Скрыть' : 'Показать'}
                  >
                    {showFinance ? '👁️' : '👁️‍🗨️'}
                  </button>
                </span>
                <span className="stat-value revenue">
                  {showFinance ? formatPrice(getTodayRevenue()) : '••••••'}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">
                  Чистая прибыль за сегодня
                </span>
                <span className="stat-value profit">
                  {showFinance ? formatPrice(getTodayProfit()) : '••••••'}
                </span>
              </div>
            </div>
            
            <div className="history-list">
              <h3>Последние чеки</h3>
              {receiptHistory.length === 0 ? (
                <p className="empty-message">История продаж пуста</p>
              ) : (
                receiptHistory.map(record => (
                  <div key={record.id} className="history-item">
                    <div className="history-header">
                      <span className="history-date">
                        {new Date(record.date).toLocaleString('ru-RU')}
                      </span>
                      <span className="history-total">
                        {formatPrice(record.total)}
                      </span>
                    </div>
                    <div className="history-details">
                      <span>Товаров: {record.items.length}</span>
                      <span>Единиц: {record.items.reduce((sum, item) => sum + item.receiptQuantity, 0)}</span>
                    </div>
                    <div className="history-actions">
                      <button 
                        className="btn-small"
                        onClick={() => viewReceiptDetails(record)}
                      >
                        👁️ Просмотр
                      </button>
                      <button 
                        className="btn-small"
                        onClick={() => printReceipt(record)}
                      >
                        🖨️ Печатать
                      </button>
                      <button 
                        className="btn-small btn-delete"
                        onClick={() => deleteReceipt(record.id)}
                      >
                        🗑 Удалить
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;