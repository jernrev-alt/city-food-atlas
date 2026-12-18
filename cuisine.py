import re
def cat(n,a,c):
 c=c.split(';')[0]
 if re.search('食堂|麦当劳|肯德基|大米先生|汉堡王|汉堡屋|华莱士|赛百味',n):return '快餐简餐'
 if re.search('咖啡|Coffee|奶茶|茶百道|霸王茶姬|喜茶|一点点|星巴克|瑞幸',n,re.I):return '咖啡茶饮'
 if a in ('pub','bar'):return '小酒馆'
 if a in ('bakery','pastry','ice_cream','confectionery') or re.search('糕|甜品|烘焙|杏花楼|沈大成|面包|西饼|冰淇淋',n):return '甜点烘焙'
 if a in ('cafe','tea') or c in ('coffee_shop','bubble_tea','tea') or re.search('咖啡|奶茶|星巴克|瑞幸',n):return '咖啡茶饮'
 if c in ('noodle','noodles','ramen','dumplings','baozi','beef_bowl') or re.search('生煎|小笼|馄饨|汤包|面馆|拉面|馒头|大壶春|饺子|米线|粉丝|德兴馆|鲜得来|老半斋|面家',n):return '面点小吃'
 if c in ('hotpot','hot_pot','barbecue','malatang') or re.search('烧烤|火锅|串串|麻辣烫|烤肉',n):return '火锅烧烤'
 if c in ('korean','sushi','japanese') or re.search('日本料理|日料|寿司|居酒屋|吉野家|韩式',n):return '日韩料理'
 if a=='fast_food':return '快餐简餐'
 if c in ('american','pizza','italian','mexican','french','western','burger','german','steak_house','spanish','tex-mex') or re.search('披萨|牛排|西餐|比萨|必胜客',n):return '西餐'
 if c in ('thai','asian','vietnamese','indian','kebab','turkish'):return '其他风味'
 if c in ('chinese','regional','taiwanese','cantonese','sichuan') or re.search('菜馆|饭店|酒家|家常|本帮|湘菜|川菜|餐厅|小炒',n):return '中餐'
 return '其他'
