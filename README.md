# 城市食记 · City Food Atlas

一份自己保管的美食地图。记下哪家店吃过、该点什么、人均多少，再从当前位置或地图上的任意一点找附近的店。地图和食记可以离线使用，联网查询分店由可选的 Chrome 插件完成。

[下载全部城市与源码](https://github.com/jernrev-alt/city-food-atlas/archive/refs/heads/main.zip) · [制作自己的城市](#制作自己的城市) · [安装分店助手](#安装分店助手) · [许可证](LICENSE)

## 第一次使用

1. 在 GitHub 点 **Code → Download ZIP**，解压整个目录，用新版 Chrome 打开 **index.html**。别直接在压缩包或 GitHub 源码预览里打开。
2. 选择城市。每座城市是独立的 `.atlas.html` 文件，浏览器返回上一页即可换城。也可以只复制想要的城市文件到另一台电脑。
3. 点「地图找店」搜店名，或点地图后「记一家」。可以记录照片、价格、评价、菜品、连锁和不同分店的出品差异。点「选点搜附近」或「我的位置」，按直线距离查找。门店目录可能不全，距离不代表步行路线。
4. 「备份与恢复」导出的 JSON 才包含你的食记。移动或更新文件、换设备和清理浏览器前请先备份。发给朋友时用「分享食记」挑选内容，支持只读和可独立编辑的副本。不要提交私人备份、分享文件或照片到公开仓库。

| 内置示例 | 大致范围 | 底图餐饮点 | 原始来源 |
| --- | --- | ---: | --- |
| 上海 | 市域摘录 | 6,261 | [上海](https://download.geofabrik.de/asia/china/shanghai.html) |
| 北京 | 中心城区约 24 × 24 公里 | 3,838 | [北京](https://download.geofabrik.de/asia/china/beijing.html) |
| 杭州 | 约 36 × 36 公里 | 868 | [浙江](https://download.geofabrik.de/asia/china/zhejiang.html) |

上表是随包快照的数量，不代表当地实际在营门店数。城市之间独立保存，原有上海私人版也与此公开版分开存放。旧上海备份可在上海示例中手动导入。不要把地理范围不同的存档混用。

## 制作自己的城市

**地图从哪里来？** 从 [Geofabrik 全球下载目录](https://download.geofabrik.de/) 依次选择洲、国家和地区。中国用户可直接访问 [中国分省目录](https://download.geofabrik.de/asia/china.html)，下载覆盖目标区域的 **.osm.pbf** 文件。例如苏州选江苏，深圳选广东，杭州选浙江。下载的是 OpenStreetMap 数据，工具会从里面提取道路、绿地、水系、地标和餐饮点。无需地图密钥，不要下载地图网站的缓存瓦片。

**怎样确定中心？** 在 [OpenStreetMap](https://www.openstreetmap.org/) 移到目标地区，右键选择查询地址或显示地址。分享链接末尾常见 `#map=缩放级别/纬度/经度`。命令中请反过来写 **经度 纬度**。输入 WGS84 经纬度，避免直接填高德 GCJ-02 或百度坐标。

只用现成地图无需安装 Python。制图者可安装 Python 3.12，在项目目录打开终端，先创建虚拟环境。

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Windows PowerShell 可用 `py -3.12 -m venv .venv` 和 `.venv\Scripts\Activate.ps1`，或直接把下方的 python 换成 `.venv\Scripts\python.exe`。

将下载好的文件放到项目目录，下面用杭州举例。路径含空格时请加引号。

```sh
python city.py zhejiang-latest.osm.pbf --name 杭州 --center 120.155 30.274 --km 18 --dp-city 3 --out build/hangzhou
```

打开 `build/hangzhou/city.atlas.html` 即可离线使用。`city.json.gz` 是可复用的公开底图。也可以在任何城市页面「备份与恢复 → 另存公开底图数据」取出它。只拿到该压缩底图时，用 `python build.py city.json.gz my-city.atlas.html` 即可生成页面。

- **更大区域**。--km 是正方形半宽，取 1–100 公里。比如 40 约覆盖 80 × 80 公里。源文件本身必须覆盖所需区域。边界附近可以选择更大的上级数据包。省级输入仍需扫描全文件，建议先用 10–20 公里试做。跨省长途旅行建议拆成多张地图，一次只展开一张。大范围地图占用更多内存，低内存手机可能打不开。
- **更换城市**。修改名称、中心、范围和输出目录即可。--dp-city 可省略，未指定时不自动查询点评。不要把城市邮编或行政区划代码当作点评编号。取名和中心确定后应保持一致，缩小范围之前先检查旧食记是否会落到图外。
- **加入选城页**。使用下方命令将底图加入一个单独目录。多次运行可追加不同城市，相同代号会替换该地图。可一次传入多组 --add。整个目录可以打包发给朋友。

```sh
python library.py --out build/trip --add hangzhou build/hangzhou/city.json.gz
```

打开 `build/trip/index.html`。想加入仓库现有三个示例，在项目根目录运行 `python library.py --add suzhou build/suzhou/city.json.gz`，前提是你已制好苏州底图。只运行 `python library.py` 会用现有城市页面内的底图和最新源码重建所有页面与入口。请把个人分享文件放在发布目录之外。

## 安装分店助手

可选，适用于桌面 Chrome 的本地文件。不开启插件也能使用离线品牌匹配、手动标注和粘贴分店列表。

1. 下载并解压项目。在 Chrome 打开 `chrome://extensions`，开启「开发者模式」，选择「加载已解压的扩展程序」，选中含 `manifest.json` 的项目根目录。也可只将 manifest.json 和三个 extension-*.js 文件放入空文件夹加载。
2. 在此扩展的「详情」中允许访问文件网址，重新打开以 `.atlas.html` 结尾的城市页面。原来的「沪上食记.html」仍可按上海查询。插件不注入普通网站上的地图。
3. 在「备份与恢复 → 大众点评 · 查询地区」检查城市。内置上海、北京、杭州分别预设 1、2、3。其他地区请先在 [大众点评](https://www.dianping.com/) 选择所在城市并搜索一次，把形如 `https://www.dianping.com/search/keyword/城市编号/0_店名` 的网页地址粘到设置中保存。程序只取数字编号。确认结果页城市无误后再开启自动查询。切换编号会关闭原有自动查询开关。
4. 打开自己的食记，点「查找其他分店」。也可以在新增时勾选自动查询。只会打开一次所选地区的搜索，读取当前可见的最多 30 个结果，不自动翻页。仅在名称与地图地标等信息能够匹配时估算位置，不确定的留给你手动选点。结果可能不完整，同名未必同品牌。
5. 需要登录或验证时请在点评网页自行完成。网页改版、无当地服务或插件不可用时，可关闭查询，手动粘贴「品牌（分店名）」列表，或在地图上直接添加。跨市地图一次只查所选的一个点评地区，切换地区后可再次查找。

**隐私和适用范围**。定位需浏览器许可，只在点击时请求一次。手机宜通过 HTTPS 打开，文件预览器不一定能运行网页。地图按本机坐标算距离，搜索起点不写进食记备份。插件仅向点评发起含城市编号和店名的网页搜索，网站会按浏览器现有登录状态处理访问。扩展仅把本次查询显示的店名、店铺编号和停业标记交回发起页，不读取账号密码或导出 Cookie。高德、点评等外链需要联网。请遵守相关网站的使用规则，勿批量采集、绕过验证或把搜索结果当作开放数据库发布。

## 开发与贡献

- `city.py`、`cuisine.py`、`enrich.py` 负责提取与分类。地图数据格式为 gzip 压缩的 JSON，包含图形、地标、门店、边界和城市元数据。
- `template.html`、`style.css` 与网页脚本是应用源文件。`build.py` 封装单个城市，`shelf.html` 和 `library.py` 制作选城页。请从源码修改并重建，不要直接手改内嵌的压缩数据。
- `python check_release.py` 在本机核对示例和发布内容。可选的 `python check_browser.py --chrome "Chrome for Testing 可执行文件路径"` 需要另装 Playwright，使用隔离浏览器和模拟点评结果，不调用真实点评服务。
- 欢迎提交地区适配、分类改进和可复现问题。附上地图来源、生成参数和匿名示例，请勿附私人食记、定位、身份信息或登录凭据。

## 许可

应用、制图工具及 Chrome 扩展按 [GNU GPL v3.0 only](LICENSE) 发布，分发时请保留许可和相应源码。软件按现状提供，不作担保。

城市地图数据库和网页中内嵌的地图数据另行适用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。© [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，由 [Geofabrik](https://download.geofabrik.de/) 提供地区提取文件，经本项目筛选、简化和分类。可从每个城市的备份面板导出对应完整衍生底图。保留署名、来源、许可和底图获取入口。用户自己的照片、食记以及第三方服务内容不包含在代码许可内。
