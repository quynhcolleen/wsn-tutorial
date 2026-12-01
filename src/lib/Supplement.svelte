<script lang="ts">
  import Disclosure from "./ui/Disclosure.svelte";
  let { chapter, afterMap = false }: { chapter: string; afterMap?: boolean } = $props();
</script>

{#if chapter === 'pin'}
  <Disclosure title="Nếu có số đo thứ ba thì sao?">
    <p>
      A và B vẫn còn pin, nhưng <strong>máy giữa đã cạn pin</strong>. Muốn số đo mới về được nhà, chúng cần một đường
      khác. Bài tiếp theo cho bạn thử chọn đường đó.
    </p>
    <p>
      Trong mạng lớn, nhiều máy có thể cùng gửi qua một nhóm máy gần nhà. Nhóm này thường cạn pin sớm,
      tạo thành <b>vùng cạn năng lượng</b> (energy hole). Dự án ghi lại thời điểm máy đầu tiên hết pin
      để so sánh các cách chọn đường.
    </p>
  </Disclosure>
{:else if chapter === 'chon-duong'}
       <div class="read">
         <p>
           <b>Định tuyến</b> (routing) là cách chọn đường cho gói. Một <b>giao thức</b> là bộ quy tắc các
           máy dùng để thực hiện việc đó. Chọn “Để mạng chọn” để thử từng giao thức trên cùng một bản đồ.
         </p>
       </div>
       <Disclosure title="Vì sao bốn giao thức có thể chọn cùng một đường?">
         <ul>
           <li>
             <b>Shortest-hop</b> đếm số lần phải gửi. Từ nhà, đánh dấu các máy cách một chặng, rồi hai
             chặng… Đây là cách tìm theo từng lớp (BFS).
           </li>
           <li>
             <b>MTE</b> (Minimum Transmission Energy) gán cho mỗi liên kết một chi phí bằng năng lượng phát
             cộng năng lượng thu. Thuật toán Dijkstra cộng chi phí dọc từng đường và tìm tổng nhỏ nhất. Một
             máy còn ít pin vẫn có thể nằm trên đường rẻ nhất.
           </li>
           <li>
             <b>AODV rút gọn</b> phát câu hỏi tìm đường (RREQ). Mỗi máy chuyển tiếp một lần cho cùng câu
             hỏi. Nhà gửi lời đáp (RREP) ngược đường nhận câu hỏi đầu tiên. Máy lưu đường cho các gói sau
             đến khi đường hỏng hoặc hết hạn. Trong hình, các máy rảnh nên nhánh hai chặng đến trước. Đồ án
             lược bỏ sửa đường cục bộ và xử lý đầy đủ số thứ tự của AODV.
           </li>
           <li>
             <b>GEAR-based</b> ưu tiên máy còn sống, gần nhà hơn và còn ít nhất 20% pin ban đầu. Trong số
             đó, <strong>điểm càng thấp càng tốt</strong>. Alpha cao ưu tiên gần nhà, alpha thấp ưu tiên pin còn nhiều. Nếu
             bị kẹt, máy thử hàng xóm chưa ghé và tăng điểm phạt ở chỗ cụt. Gói ghi lại các máy đã ghé và
             mang giới hạn số chặng.
           </li>
         </ul>
       </Disclosure>
       <Disclosure title="Thử tính điểm GEAR cho B và C">
         <p>
           Với mỗi hàng xóm đủ điều kiện, A lấy khoảng cách còn lại đến nhà chia cho khoảng cách từ A đến
           nhà. Một máy còn 24% pin đã dùng 76%, viết thành 0,76. Khi chưa gặp ngõ cụt, điểm phạt bằng 0.
         </p>
         <pre><code>điểm = alpha × tỷ lệ khoảng cách còn lại
  + (1 − alpha) × tỷ lệ pin đã dùng
  + điểm phạt</code></pre>
         <p>
           B cách nhà khoảng 23 m, C khoảng 38,5 m, còn A cách nhà 42 m. Đặt alpha bằng 0,5, B được khoảng
           0,655 điểm và C khoảng 0,508 điểm. <strong>C được chọn.</strong> Kéo alpha lên 1 rồi xem quyết định thay đổi thế
           nào.
         </p>
       </Disclosure>
       <Disclosure title="Pin nào được tính trong hình?">
         <p>
           Để nhìn rõ hai lần gửi, ví dụ dùng pin ban đầu danh định 1.000 µJ và cho B bắt đầu ở 24%, C ở
           90%, D ở 95%. Hình chỉ trừ phần năng lượng của hai gói số đo. Các phần trăm dùng để chọn đường
           GEAR lấy từ lần thông báo pin gần nhất. Trong thiết kế đầy đủ, cứ 10 vòng máy lại phát tin HELLO
           để cập nhật ước lượng. Trong thời gian chờ, số liệu có thể cũ.
         </p>
         <p>
           Năng lượng cho bản tin điều khiển cũng có giá. Với bản tin phát cho mọi máy trong tầm, máy gửi
           trả chi phí phát một lần và từng hàng xóm trả chi phí thu một lần. Bản tin gửi riêng chỉ tính
           thu ở đích. Sổ năng lượng của mạng cộng cả dữ liệu lẫn điều khiển trên các nút dùng pin.
         </p>
       </Disclosure>
{:else if chapter === 'dong-ho'}
  <div class="read">
    <p>
      Mỗi chặng dài <strong>20 m</strong>. Gói chứa <strong>4.000 bit</strong> (bit là đơn vị đo lượng thông tin).
      Với tốc độ <strong>250.000 bit mỗi giây</strong>, radio cần 4.000 ÷ 250.000 = 0,016 giây để phát gói,
      tức <strong>16 mili giây (ms) mỗi chặng</strong>.
    </p>
    <p>
      Khi gói xuất hiện, radio ở A còn bận. Gói <strong>chờ 8 ms</strong> rồi mới được phát, nên B nhận
      xong ở <strong>mốc 24 ms</strong> (8 + 16). Đồng hồ nhảy từ sự kiện này tới sự kiện kế tiếp.
      Đó là <strong>mô phỏng sự kiện rời rạc</strong>.
    </p>
  </div>
  <Disclosure title="Khi B nhận gói, chương trình làm gì?">
    <p>
      Một <strong>chương trình</strong> là tập hợp các chỉ dẫn cho máy tính. Trong tình huống
      “B còn đủ pin”, gói được phép đi hai chặng. Chặng đầu đưa gói từ A đến B.
    </p>
    <dl class="packet-concepts">
      <div>
        <dt>Sự kiện</dt>
        <dd><strong>B nhận xong gói ở mốc 24 ms.</strong> Việc xảy ra ở một thời điểm xác định như vậy
          được gọi là sự kiện. Theo thiết kế, thư viện SimPy xử lý các sự kiện theo thứ tự thời gian.</dd>
      </div>
      <div>
        <dt>Biến</dt>
        <dd>Chương trình dùng biến <code>ttl</code> để lưu số chặng gói còn được đi. Sau chặng A → B,
          giá trị này <strong>giảm từ 2 xuống 1</strong>. Gói còn một chặng để về nhà.</dd>
      </div>
      <div>
        <dt>Hàm</dt>
        <dd>Để dùng lại phép tính năng lượng thu, ta viết nó thành một hàm. Với gói dài
          <strong>4.000 bit</strong>, ta gọi <code>e_rx(4000)</code>. Kết quả cho biết B dùng
          <strong>200 µJ</strong> để nhận gói.</dd>
      </div>
    </dl>
  </Disclosure>
  <Disclosure title="Trong mô phỏng đầy đủ còn những quy tắc nào?">
    <p>
      Mỗi máy tạo gói định kỳ, mặc định <strong>5 giây một lần</strong>. Mỗi máy có một radio với hàng đợi theo thứ tự
      đến. Máy đứng yên, mô hình giả sử sóng lý tưởng và nút thu có nguồn điện vô hạn. Gói có thể bị
      hủy khi hết chặng cho phép, gặp ngõ cụt, mất đường hoặc máy tiếp theo chết.
    </p>
    <p>
      Theo thiết kế, chỉ các hàm chi năng lượng của mạng mới được trừ pin. Lần truyền làm cạn pin vẫn
      hoàn tất. Máy vừa chết bị loại khỏi các lựa chọn kế tiếp. Tổng các khoản đã ghi phải khớp tổng
      năng lượng tiêu hao của các nút dùng pin.
    </p>
  </Disclosure>
{:else if chapter === 'phep-tinh'}
            <div class="read">
              <p>
                <b>Joule</b> (J) là đơn vị năng lượng. Một joule bằng một triệu microjoule (µJ). Python trả về
                joule. Trang này đổi sang µJ cho dễ đọc. Với gói 4.000 bit đi 30 m, phần điện tử cần 200 µJ,
                phần khuếch đại sóng cần 36 µJ. Máy phát dùng tổng cộng <strong>236 µJ</strong>. Máy thu cần <strong>200 µJ</strong>.
              </p>
            </div>
            <Disclosure title="Mở công thức và đọc từng ký hiệu">
              <p>
                Gọi <i>k</i> là số bit và <i>d</i> là khoảng cách tính bằng mét. Mỗi bit cần
                <code>E_elec</code> cho phần điện tử. Hai hệ số <code>eps_fs</code> và <code>eps_mp</code> cho
                biết tốn bao nhiêu năng lượng để khuếch đại sóng theo khoảng cách.
              </p>
              <pre><code>E_rx = k × E_elec
  d₀   = √(eps_fs / eps_mp)
  E_tx = k × (E_elec + eps_fs × d²)   khi d &lt; d₀
  E_tx = k × (E_elec + eps_mp × d⁴)   khi d ≥ d₀</code></pre>
              <p>
                Với thông số gốc, hai công thức phát gặp nhau ở khoảng <b>87,706 m</b>. Bán kính
                <b>25 m</b> trong cấu hình lại trả lời câu hỏi khác: hai máy nào đủ gần để làm hàng xóm? Bài
                tính 100 m giúp kiểm tra nhánh công thức thứ hai. Một liên kết 100 m nằm ngoài tầm của cấu hình
                mặc định.
              </p>
              <p>
                Thêm một chặng có thể giảm năng lượng khuếch đại vì khoảng cách ngắn lại, nhưng phải trả thêm
                chi phí phát và thu. Với đường gồm <i>n</i> chặng đều nhau trải dài <i>D</i> mét, các nút dùng
                pin chi <code>n × E_tx(k, D/n) + (n − 1) × E_rx(k)</code>. Nút thu cuối dùng điện lưới.
              </p>
            </Disclosure>
{:else if chapter === 'ma-nguon'}
            <h2 id="code-terminal-heading" tabindex="-1">Mở terminal lần đầu</h2>
            <div class="read">
              <p>
                <b>Terminal</b> là cửa sổ để gõ lệnh cho máy tính. Trên máy có dự án, mở thư mục
                <code>wsn</code> đang chứa <code>README.md</code> và <code>Makefile</code>. Trên Linux, chọn
                “Open in Terminal” trong thư mục này. Nếu dùng VS Code, mở thư mục rồi chọn
                <b>Terminal → New Terminal</b>. Các lệnh dưới đây dùng Bash.
              </p>
              <p>Gõ từng lệnh rồi nhấn Enter. Chờ cho dấu nhắc nhập lệnh xuất hiện lại trước khi gõ tiếp.</p>
              <ol class="commands">
                <li>
                  <code>ls</code>
                  <div>
                    Liệt kê nội dung thư mục. Nếu đang ở đúng thư mục dự án, bạn sẽ thấy <code>Makefile</code>,
                    <code>src</code> và <code>configs</code>.
                  </div>
                </li>
                <li>
                  <code>make up</code>
                  <div>
                    Chuẩn bị môi trường Python riêng rồi mở Bash trong môi trường ấy. Khi dấu nhắc nhập lệnh
                    xuất hiện lại, bạn có thể chạy Python. Lần đầu cần Bash, GNU Make, Python 3.11 trở lên có
                    <code>venv</code> và <code>ensurepip</code>, cùng nguồn cài thư viện.
                  </div>
                </li>
                <li>
                  <code>python -m src.radio</code>
                  <div>
                    Chạy phần <code>radio</code> trong thư mục <code>src</code>. Với cấu hình gốc, tìm dòng 30 m
                    trong bảng. Bạn sẽ thấy máy phát dùng <strong>236 µJ</strong>.
                    <Disclosure title="Xem bảng để đối chiếu">
                      <p>Python dùng dấu chấm làm dấu thập phân.</p>
                      <pre><code>Packet size: 4000 bits
  Distance (m)    E_Tx (µJ)
         0.000      200.000
        30.000      236.000
        87.706      507.692
       100.000      720.000</code></pre>
                    </Disclosure>
                  </div>
                </li>
                <li>
                  <code>exit</code>
                  <div>Thoát môi trường vừa mở. Bạn sẽ thấy lại dấu nhắc của cửa sổ lệnh ban đầu.</div>
                </li>
                <li>
                  <code>make check</code>
                  <div>
                    Kiểm tra các thư viện rồi chạy các bài kiểm thử tự động. Phiên bản dùng viết sổ tay kết thúc
                    bằng <code>16 passed</code>.
                  </div>
                </li>
              </ol>
              <p>
                Nếu Make báo thiếu mục tiêu <code>up</code>, gõ <code>pwd</code> để xem thư mục hiện tại rồi mở
                lại terminal ở thư mục chứa <code>Makefile</code>.
              </p>
            </div>
            <h2>Bản đồ của dự án</h2>
            <div class="read">
              <p>
                <span class="signal">Đã chạy được</span> <code>configs/base.yaml</code> chứa cài đặt.
                <code>src/config.py</code> đọc chúng. <code>src/radio.py</code> tính năng lượng. Thư mục
                <code>tests</code> có các ví dụ kiểm tra môi trường, cấu hình và phép tính.
              </p>
              <p>
                <span class="signal design">Theo thiết kế</span> Việc tiếp theo là tạo các máy, ghi tọa độ và
                nối các cặp đủ gần vào một đồ thị trong <code>src/network.py</code>. Sau đó mới đến động cơ
                SimPy, bốn giao thức, bộ ghi chỉ số, lệnh chạy thí nghiệm và vẽ hình. <code>results</code> và
                <code>figures</code> dành cho kết quả về sau.
              </p>
            </div>
            <Disclosure title="Đọc tiếp tệp nào khi muốn xây một phần?">
              <p>
                <code>README.md</code> giới thiệu đồ án. <code>AGENT.md</code> ghi quy ước làm việc.
                <code>plan.md</code> mục 4 mô tả vật lý và thời gian, mục 5 mô tả giao thức, mục 6 mô tả luồng
                chương trình, mục 7–8 quy định thí nghiệm và chỉ số, mục 9 chia công việc thành tám chặng phát
                triển.
              </p>
              <p>
                Trong kiến trúc dự kiến, phần mạng giữ vị trí và pin, còn giao thức trả lời “gửi cho ai tiếp
                theo?”. Phần đo lường ghi lúc tạo, giao hoặc hủy gói. Phần chạy ghép các phần trên rồi ghi một
                dòng dữ liệu cho mỗi lần chạy. NetworkX biểu diễn đồ thị, NumPy sinh vị trí, pandas đọc bảng kết
                quả, Matplotlib vẽ hình và SciPy hỗ trợ kiểm định thống kê.
              </p>
            </Disclosure>
{:else if chapter === 'thi-nghiem'}
  {#if afterMap}
    <Disclosure title="Biến hình vừa vẽ thành một phép kiểm thử">
      <p>
        Cho phần tạo mạng bốn vị trí trên và bán kính 20 m. Kiểm tra danh sách cạnh đúng bằng A–B, B–C
        và C–Nhà. Cặp cách nhau đúng 20 m vẫn nối được. Kiểm tra thêm rằng A đi được đến nhà qua các
        cạnh này. Nếu B cạn pin thì A bị cô lập.
      </p>
      <p>
        Với bản đồ ngẫu nhiên, bước xây tiếp theo là tạo tọa độ bằng NumPy, nối mọi cặp có khoảng cách
        không quá bán kính rồi dùng NetworkX kiểm tra toàn mạng liên thông. Theo kế hoạch, thử sinh lại
        tối đa 100 lần nếu bị tách rời. Hai lần xây với cùng cấu hình và seed phải cho cùng tọa độ. Đây
        là các điều kiện cụ thể để biết phần mã mới hoạt động.
      </p>
    </Disclosure>
  {:else}
    <h2>Làm sao so sánh hai cách chọn đường?</h2>
    <div class="read">
      <p>
        Giả sử cách thứ nhất chạy trên khu vườn có nhiều máy ở gần nhà, còn cách thứ hai gặp một khu
        vườn thưa máy. Bạn sẽ khó biết chênh lệch đến từ giao thức hay từ cách bố trí. Dự án dự kiến cho
        cả bốn giao thức <strong>dùng lại từng khu vườn</strong>, rồi mới chuyển sang khu vườn khác.
      </p>
    </div>
    <Disclosure title="Từ một khu vườn đến 30 lần so sánh có cặp">
      <p>
        <b>Seed</b> là số khởi đầu để máy tính có thể tạo lại cùng một bố trí. Cấu hình phát triển có ba
        seed 0, 1, 2. Thí nghiệm chính dự kiến dùng <strong>30 seed chung</strong> cho mỗi cấu hình. Tách dòng số ngẫu
        nhiên sinh vị trí khỏi dòng dùng cho lưu lượng và giao thức để quyết định gửi gói không làm thay
        đổi bản đồ.
      </p>
      <p>
        Cấu hình gốc đặt 100 máy trong vùng 100 × 100 m, nhà ở giữa, tầm phát 25 m và pin 0,5 J. Thí
        nghiệm thay lần lượt số máy, vị trí nhà, chu kỳ gửi và pin ban đầu. Bảy cấu hình × bốn giao thức
        × 30 seed cho 840 lần chạy chính. Riêng GEAR thử 11 giá trị alpha trên cùng 30 seed để xem đánh
        đổi giữa tuổi thọ, giao gói và độ trễ.
      </p>
      <p>
        Với mỗi seed, lấy hiệu FND giữa hai giao thức. Trung bình và khoảng tin cậy 95% giúp mô tả độ
        bất định qua các bố trí. Phân tích dự kiến dùng kiểm định t theo cặp hoặc Wilcoxon nếu chênh
        lệch bị lệch nhiều. Khoảng đo của mỗi lần chạy bắt đầu ở giây 0 và kết thúc ở FND của lần đó.
      </p>
    </Disclosure>
    <Disclosure title="Nếu tuổi thọ tăng nhưng ít gói tới nhà hơn thì sao?">
      <p>
        Hãy báo cả hai con số, độ trễ và mức chênh lệch qua các seed. Một đường vòng có thể giúp máy yếu
        nghỉ nhưng cũng khiến một số gói chờ lâu hơn. Cần đối chiếu số chặng, lý do hủy và phần năng
        lượng điều khiển để tìm nguyên nhân. Kết quả trong sổ tay là ví dụ học. Kết luận của đồ án cần
        số đo từ bộ mô phỏng hoàn chỉnh.
      </p>
    </Disclosure>
    <h2>Tự xây bản đồ đầu tiên</h2>
    <p class="read">
      Bài tập cho phần mã tiếp theo. Bốn máy nằm dọc một luống cây. Mỗi máy gửi <strong>xa nhất 20 m</strong>. Hãy vẽ
      mạng bằng cách đánh dấu từng cặp có thể gửi trực tiếp cho nhau.
    </p>
  {/if}
{/if}
