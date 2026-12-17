export type ApiKind = "REST" | "GraphQL";

export type CatalogCategory =
  | "Shopify Payments"
  | "Orders & Fulfillment"
  | "Transactions & Refunds"
  | "Catalog & Customers";

export interface PresetParam {
  key: string;
  value: string;
  enabled: boolean;
  type: string;
  note: string;
}

export interface ApiPreset {
  id: string;
  title: string;
  category: CatalogCategory;
  kind: ApiKind;
  method: "GET" | "POST";
  endpoint: string;
  summary: string;
  requiredScopes: string[];
  pagination: string;
  gotchas: string[];
  officialDocUrl: string;
  params?: PresetParam[];
  graphqlQuery?: string;
  graphqlVariables?: string;
  keyFields: Array<{ field: string; meaning: string }>;
  mockResponse: unknown;
}

export const STORE_PRESETS = [
  {
    label: "Store_Test_A",
    domain: "Store_Test_A.myshopify.com",
  },
  {
    label: "Store_Test_B",
    domain: "Store_Test_B.myshopify.com",
  },
  {
    label: "Store_Test_C",
    domain: "Store_Test_C.myshopify.com",
  },
];

export const API_VERSIONS = [
  { version: "2026-04", label: "2026-04 (Latest Stable)", deprecated: false },
  { version: "2026-01", label: "2026-01 (Stable)", deprecated: false },
  { version: "2025-10", label: "2025-10 (Stable)", deprecated: false },
  { version: "2025-07", label: "2025-07 (Deprecated Soon)", deprecated: true },
];

export const API_CATALOG: ApiPreset[] = [
  {
    id: "rest-balance-transactions",
    title: "Balance Transactions (All / Filter)",
    category: "Shopify Payments",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/shopify_payments/balance/transactions.json",
    summary:
      "Lấy danh sách biến động số dư Shopify Payments (charge, refund, dispute, adjustment) kèm fee và net.",
    requiredScopes: ["read_shopify_payments_payouts"],
    pagination: "Link header (page_info) hoặc since_id / last_id",
    gotchas: [
      "Không truyền đồng thời page_info với since_id hoặc payout_id ở các trang sau.",
      "Nhiều record có thể cùng source_order_id hoặc source_order_transaction_id (vd: 1 charge + 1 dispute + 1 adjustment) — đây là hành vi bình thường.",
      "Muốn lấy chi tiết bằng chứng dispute, cần gọi thêm endpoint Disputes.",
    ],
    officialDocUrl:
      "https://shopify.dev/docs/api/admin-rest/latest/resources/transactions-balance",
    params: [
      {
        key: "payout_id",
        value: "88001234003",
        enabled: false,
        type: "number",
        note: "Lọc các transaction thuộc một payout cụ thể",
      },
      {
        key: "since_id",
        value: "9100123456000",
        enabled: false,
        type: "number",
        note: "Lấy các record có id lớn hơn giá trị này",
      },
      {
        key: "last_id",
        value: "",
        enabled: false,
        type: "number",
        note: "Lấy các record có id nhỏ hơn (phân trang ngược)",
      },
      {
        key: "limit",
        value: "50",
        enabled: true,
        type: "1..250",
        note: "Số lượng bản ghi mỗi trang (mặc định 50, tối đa 250)",
      },
      {
        key: "processed_at_min",
        value: "2026-12-01T00:00:00Z",
        enabled: false,
        type: "ISO 8601",
        note: "Lọc theo thời điểm xử lý tối thiểu",
      },
    ],
    keyFields: [
      { field: "source_order_id", meaning: "ID đơn hàng gốc (null nếu là payout/adjustment chung)" },
      { field: "source_order_transaction_id", meaning: "ID của OrderTransaction tương ứng" },
      { field: "amount / fee / net", meaning: "Số tiền gộp, phí Shopify Payments và thực nhận (chuỗi)" },
      { field: "adjustment_reason", meaning: "Lý do điều chỉnh khi type là dispute hoặc adjustment" },
    ],
    mockResponse: {
      transactions: [
        {
          id: 9100123456001,
          type: "charge",
          test: false,
          payout_id: 88001234003,
          payout_status: "in_transit",
          currency: "USD",
          amount: "284.00",
          fee: "8.54",
          net: "275.46",
          source_id: 7200123456001,
          source_type: "OrderTransaction",
          source_order_id: 5890123456001,
          source_order_transaction_id: 7200123456001,
          adjustment_reason: null,
          processed_at: "2026-12-15T14:22:15Z",
        },
        {
          id: 9100123456003,
          type: "refund",
          test: false,
          payout_id: 88001234003,
          payout_status: "in_transit",
          currency: "USD",
          amount: "-110.00",
          fee: "0.00",
          net: "-110.00",
          source_id: 7200123455999,
          source_type: "Refund",
          source_order_id: 5890123455998,
          source_order_transaction_id: 7200123455999,
          adjustment_reason: null,
          processed_at: "2026-12-15T08:30:22Z",
        },
        {
          id: 9100123456004,
          type: "dispute",
          test: false,
          payout_id: 88001234003,
          payout_status: "in_transit",
          currency: "USD",
          amount: "-108.00",
          fee: "15.00",
          net: "-123.00",
          source_id: 66001234001,
          source_type: "Dispute",
          source_order_id: 5890123455998,
          source_order_transaction_id: 7200123455998,
          adjustment_reason: "dispute_loss_hold",
          processed_at: "2026-12-15T11:18:04Z",
        },
      ],
    },
  },
  {
    id: "rest-payouts",
    title: "Shopify Payments Payouts",
    category: "Shopify Payments",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/shopify_payments/payouts.json",
    summary:
      "Danh sách các đợt chuyển tiền về ngân hàng (payout) kèm summary tổng charges, refunds, adjustments.",
    requiredScopes: ["read_shopify_payments_payouts"],
    pagination: "since_id / last_id hoặc Link page_info",
    gotchas: [
      "Để đối soát chi tiết từng giao dịch trong 1 payout, lấy payout.id rồi gọi balance/transactions.json?payout_id={id}.",
      "Trạng thái gồm: scheduled, in_transit, paid, failed, canceled.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-rest/latest/resources/payouts",
    params: [
      {
        key: "status",
        value: "paid",
        enabled: false,
        type: "enum",
        note: "scheduled | in_transit | paid | failed | canceled",
      },
      {
        key: "date_min",
        value: "2026-12-01",
        enabled: false,
        type: "YYYY-MM-DD",
        note: "Ngày payout tối thiểu",
      },
      {
        key: "limit",
        value: "25",
        enabled: true,
        type: "1..250",
        note: "Số lượng payout trả về",
      },
    ],
    keyFields: [
      { field: "id", meaning: "Payout ID dùng để lọc ở balance/transactions.json" },
      { field: "summary.charges_gross_amount", meaning: "Tổng gross từ các giao dịch bán hàng" },
      { field: "summary.charges_fee_amount", meaning: "Tổng phí giao dịch bị trừ" },
    ],
    mockResponse: {
      payouts: [
        {
          id: 88001234003,
          status: "in_transit",
          date: "2026-12-16",
          currency: "USD",
          amount: "450.25",
          summary: {
            charges_gross_amount: "704.00",
            charges_fee_amount: "20.75",
            refunds_gross_amount: "-110.00",
            adjustments_gross_amount: "-15.00",
            reserved_funds_gross_amount: "-108.00",
          },
        },
        {
          id: 88001234002,
          status: "paid",
          date: "2026-12-14",
          currency: "USD",
          amount: "312.80",
          summary: {
            charges_gross_amount: "535.00",
            charges_fee_amount: "16.20",
            refunds_gross_amount: "-71.00",
            adjustments_gross_amount: "-120.00",
            reserved_funds_gross_amount: "0.00",
          },
        },
      ],
    },
  },
  {
    id: "rest-disputes",
    title: "Shopify Payments Disputes",
    category: "Shopify Payments",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/shopify_payments/disputes.json",
    summary:
      "Lấy danh sách tranh chấp / chargeback kèm hạn nộp bằng chứng (evidence_due_by) và lý do ngân hàng.",
    requiredScopes: ["read_shopify_payments_disputes"],
    pagination: "since_id / last_id hoặc Link page_info",
    gotchas: [
      "Cần scope riêng read_shopify_payments_disputes (khác với scope của Payouts).",
      "Balance Transactions chỉ chứa số tiền hold/reversal, còn lý do & deadline nằm ở API này.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-rest/latest/resources/dispute",
    params: [
      {
        key: "status",
        value: "needs_response",
        enabled: true,
        type: "enum",
        note: "needs_response | under_review | charge_refunded | accepted | won | lost",
      },
      {
        key: "initiated_at",
        value: "",
        enabled: false,
        type: "YYYY-MM-DD",
        note: "Lọc theo ngày mở dispute",
      },
    ],
    keyFields: [
      { field: "order_id", meaning: "ID đơn hàng bị chargeback" },
      { field: "evidence_due_by", meaning: "Deadline bắt buộc phải gửi bằng chứng" },
      { field: "reason", meaning: "fraudulent | product_not_received | unrecognized | duplicate" },
    ],
    mockResponse: {
      disputes: [
        {
          id: 66001234001,
          order_id: 5890123455998,
          type: "chargeback",
          amount: "108.00",
          currency: "USD",
          reason: "product_not_received",
          network_reason_code: "13.1",
          status: "needs_response",
          evidence_due_by: "2026-12-24T23:59:59Z",
          evidence_sent_on: null,
          initiated_at: "2026-12-15T11:18:04Z",
        },
      ],
    },
  },
  {
    id: "gql-balance-transactions",
    title: "Balance Transactions (GraphQL)",
    category: "Shopify Payments",
    kind: "GraphQL",
    method: "POST",
    endpoint: "/admin/api/{version}/graphql.json",
    summary:
      "Truy vấn Shopify Payments balanceTransactions bằng GraphQL kèm associatedOrder và associatedPayout trong 1 request.",
    requiredScopes: ["read_shopify_payments_payouts"],
    pagination: "GraphQL Cursor (first + after + pageInfo.endCursor)",
    gotchas: [
      "GraphQL không chuyển đổi 1-1 từ tham số REST (ví dụ payout_id phải đi qua node payout hoặc filter phù hợp).",
      "Theo dõi extensions.cost.throttleStatus để tránh vượt bucket rate limit.",
    ],
    officialDocUrl:
      "https://shopify.dev/docs/api/admin-graphql/latest/objects/ShopifyPaymentsBalanceTransaction",
    graphqlQuery: `query GetBalanceTransactions($first: Int!, $after: String) {
  shopifyPaymentsAccount {
    id
    balanceTransactions(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          type
          test
          amount { amount currencyCode }
          fee { amount currencyCode }
          net { amount currencyCode }
          sourceId
          sourceType
          associatedOrder { id name }
          associatedPayout { id status }
          transactionDate
        }
      }
    }
  }
}`,
    graphqlVariables: JSON.stringify({ first: 10, after: null }, null, 2),
    keyFields: [
      { field: "associatedOrder", meaning: "Trả thẳng object Order { id name } không cần gọi thêm API" },
      { field: "extensions.cost", meaning: "Điểm query cost thực tế và số điểm còn lại trong bucket" },
    ],
    mockResponse: {
      data: {
        shopifyPaymentsAccount: {
          id: "gid://shopify/ShopifyPaymentsAccount/1002931",
          balanceTransactions: {
            pageInfo: {
              hasNextPage: true,
              endCursor: "eyJsYXN0X2lkIjo5MTAwMTIzNDU2MDAzfQ==",
            },
            edges: [
              {
                node: {
                  id: "gid://shopify/ShopifyPaymentsBalanceTransaction/9100123456001",
                  type: "CHARGE",
                  test: false,
                  amount: { amount: "284.00", currencyCode: "USD" },
                  fee: { amount: "8.54", currencyCode: "USD" },
                  net: { amount: "275.46", currencyCode: "USD" },
                  sourceId: "7200123456001",
                  sourceType: "OrderTransaction",
                  associatedOrder: { id: "gid://shopify/Order/5890123456001", name: "#10421" },
                  associatedPayout: {
                    id: "gid://shopify/ShopifyPaymentsPayout/88001234003",
                    status: "IN_TRANSIT",
                  },
                  transactionDate: "2026-12-15T14:22:15Z",
                },
              },
            ],
          },
        },
      },
      extensions: {
        cost: {
          requestedQueryCost: 34,
          actualQueryCost: 19,
          throttleStatus: { maximumAvailable: 2000, currentlyAvailable: 1981, restoreRate: 100 },
        },
      },
    },
  },
  {
    id: "rest-orders-list",
    title: "Orders List (Projected Fields)",
    category: "Orders & Fulfillment",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/orders.json",
    summary:
      "Lấy danh sách Orders với bộ lọc status=any và fields projection giúp payload nhẹ tối đa.",
    requiredScopes: ["read_orders", "read_all_orders (> 60 ngày)"],
    pagination: "Link header (page_info) — chỉ truyền page_info + limit ở trang tiếp theo",
    gotchas: [
      "Nếu không truyền status=any, Shopify mặc định chỉ trả các đơn status=open.",
      "Thiếu scope read_all_orders thì chỉ đọc được đơn hàng trong 60 ngày gần nhất.",
      "Khi dùng Link header page_info để sang trang sau, phải bỏ toàn bộ filter khác trừ limit và fields.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-rest/latest/resources/order",
    params: [
      {
        key: "status",
        value: "any",
        enabled: true,
        type: "enum",
        note: "open | closed | cancelled | any (nên luôn đặt any khi sync)",
      },
      {
        key: "financial_status",
        value: "paid",
        enabled: false,
        type: "enum",
        note: "authorized | pending | paid | partially_paid | refunded | voided",
      },
      {
        key: "fields",
        value: "id,name,order_number,total_price,currency,financial_status,created_at",
        enabled: true,
        type: "csv",
        note: "Chỉ định trường trả về để giảm kích thước JSON",
      },
      {
        key: "limit",
        value: "50",
        enabled: true,
        type: "1..250",
        note: "Số lượng đơn mỗi trang",
      },
    ],
    keyFields: [
      { field: "name", meaning: "Mã hiển thị cho khách (vd: #10421)" },
      { field: "financial_status", meaning: "paid / partially_refunded / refunded / pending" },
      { field: "fulfillment_status", meaning: "fulfilled / partial / null (unfulfilled)" },
    ],
    mockResponse: {
      orders: [
        {
          id: 5890123456001,
          name: "#10421",
          order_number: 10421,
          total_price: "284.00",
          currency: "USD",
          financial_status: "paid",
          created_at: "2026-12-15T14:22:10Z",
        },
        {
          id: 5890123455998,
          name: "#10419",
          order_number: 10419,
          total_price: "420.00",
          currency: "USD",
          financial_status: "partially_refunded",
          created_at: "2026-12-14T10:12:44Z",
        },
      ],
    },
  },
  {
    id: "gql-orders-details",
    title: "Orders + Line Items + Customer (GraphQL)",
    category: "Orders & Fulfillment",
    kind: "GraphQL",
    method: "POST",
    endpoint: "/admin/api/{version}/graphql.json",
    summary:
      "Query chuẩn để lấy Orders kèm customer, lineItems, totalPriceSet và cursor phân trang.",
    requiredScopes: ["read_orders"],
    pagination: "GraphQL Cursor (first, after, pageInfo.endCursor)",
    gotchas: [
      "Shopify khuyến nghị dùng GraphQL cho app mới vì REST Orders API đã chuyển sang chế độ legacy với app public mới.",
      "ID trong GraphQL luôn có dạng Global ID: gid://shopify/Order/{id}.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-graphql/latest/queries/orders",
    graphqlQuery: `query GetOrders($first: Int!, $after: String, $query: String) {
  orders(first: $first, after: $after, query: $query, sortKey: CREATED_AT, reverse: true) {
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        id
        name
        createdAt
        displayFinancialStatus
        displayFulfillmentStatus
        totalPriceSet {
          shopMoney { amount currencyCode }
        }
        customer {
          id
          email
        }
        lineItems(first: 10) {
          edges {
            node {
              title
              sku
              quantity
            }
          }
        }
      }
    }
  }
}`,
    graphqlVariables: JSON.stringify(
      { first: 10, after: null, query: "financial_status:paid" },
      null,
      2
    ),
    keyFields: [
      { field: "query", meaning: "Chuỗi search syntax của Shopify (vd: financial_status:paid created_at:>=2026-12-01)" },
      { field: "totalPriceSet.shopMoney", meaning: "Tiền theo đơn vị tiền tệ gốc của store" },
    ],
    mockResponse: {
      data: {
        orders: {
          pageInfo: { hasNextPage: true, endCursor: "eyJsYXN0X2lkIjo1ODkwMTIzNDU1OTk4fQ==" },
          edges: [
            {
              node: {
                id: "gid://shopify/Order/5890123456001",
                name: "#10421",
                createdAt: "2026-12-15T14:22:10Z",
                displayFinancialStatus: "PAID",
                displayFulfillmentStatus: "FULFILLED",
                totalPriceSet: { shopMoney: { amount: "284.00", currencyCode: "USD" } },
                customer: { id: "gid://shopify/Customer/710023451", email: "emily.chen@example.com" },
                lineItems: {
                  edges: [
                    { node: { title: "Intense Hydrator Lotion 120ml", sku: "DW-HYD-120", quantity: 1 } },
                  ],
                },
              },
            },
          ],
        },
      },
    },
  },
  {
    id: "rest-order-transactions",
    title: "Order Transactions",
    category: "Transactions & Refunds",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/orders/5890123455998/transactions.json",
    summary:
      "Lấy lịch sử thanh toán của 1 đơn hàng (authorization, capture, sale, refund, void) và mã lỗi gateway.",
    requiredScopes: ["read_orders"],
    pagination: "since_id",
    gotchas: [
      "Bắt buộc truyền order_id trên path URL.",
      "parent_id dùng để nối giao dịch refund/capture về giao dịch sale/authorization gốc.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-rest/latest/resources/transaction",
    params: [
      {
        key: "in_source_currency",
        value: "true",
        enabled: false,
        type: "boolean",
        note: "Hiển thị số tiền theo presentment currency của khách",
      },
      {
        key: "since_id",
        value: "",
        enabled: false,
        type: "number",
        note: "Chỉ lấy transaction sau ID này",
      },
    ],
    keyFields: [
      { field: "kind", meaning: "authorization | capture | sale | void | refund" },
      { field: "parent_id", meaning: "ID giao dịch cha (vd: refund trỏ về capture/sale gốc)" },
      { field: "receipt.charge_id", meaning: "Mã giao dịch ở Stripe/Shopify Payments" },
    ],
    mockResponse: {
      transactions: [
        {
          id: 7200123455998,
          order_id: 5890123455998,
          parent_id: null,
          kind: "capture",
          gateway: "shopify_payments",
          status: "success",
          amount: "420.00",
          currency: "USD",
          authorization: "ch_3Q9wJk2eZvKYlo2C07kL44",
          created_at: "2026-12-14T10:12:44Z",
        },
        {
          id: 7200123455999,
          order_id: 5890123455998,
          parent_id: 7200123455998,
          kind: "refund",
          gateway: "shopify_payments",
          status: "success",
          amount: "110.00",
          currency: "USD",
          authorization: "re_3Q9wJk2eZvKYlo2C99mP12",
          created_at: "2026-12-15T08:30:18Z",
        },
      ],
    },
  },
  {
    id: "rest-order-refunds",
    title: "Order Refunds",
    category: "Transactions & Refunds",
    kind: "REST",
    method: "GET",
    endpoint: "/admin/api/{version}/orders/5890123455998/refunds.json",
    summary:
      "Xem chi tiết hoàn tiền của 1 đơn hàng: sản phẩm hoàn, thuế hoàn, restock_type và transactions đi kèm.",
    requiredScopes: ["read_orders"],
    pagination: "Trả toàn bộ refunds của order",
    gotchas: [
      "Không có endpoint lấy tất cả refunds toàn store trong REST; phải đi qua từng order_id hoặc query GraphQL orders.",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-rest/latest/resources/refund",
    params: [],
    keyFields: [
      { field: "refund_line_items[].restock_type", meaning: "return | cancel | no_restock" },
      { field: "transactions[]", meaning: "Danh sách giao dịch hoàn tiền tương ứng" },
    ],
    mockResponse: {
      refunds: [
        {
          id: 9500123401,
          order_id: 5890123455998,
          created_at: "2026-12-15T08:30:18Z",
          note: "Customer returned 1 bottle due to shipping box damage",
          restock: true,
          refund_line_items: [
            {
              id: 330019201,
              line_item_id: 1400123391,
              quantity: 1,
              subtotal: "100.00",
              total_tax: "10.00",
              restock_type: "return",
            },
          ],
          transactions: [
            {
              id: 7200123455999,
              parent_id: 7200123455998,
              amount: "110.00",
              kind: "refund",
              status: "success",
            },
          ],
        },
      ],
    },
  },
  {
    id: "gql-order-tx-refunds",
    title: "Single Order + Transactions + Refunds (GraphQL)",
    category: "Transactions & Refunds",
    kind: "GraphQL",
    method: "POST",
    endpoint: "/admin/api/{version}/graphql.json",
    summary:
      "Lấy cùng lúc thông tin Order, Transactions và Refunds chỉ với 1 lần gọi theo Order GID.",
    requiredScopes: ["read_orders"],
    pagination: "Order.transactions(first: 20)",
    gotchas: [
      "Thay thế hoàn hảo việc phải gọi 3 REST endpoint riêng lẻ (/orders/{id}, /transactions, /refunds).",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-graphql/latest/queries/order",
    graphqlQuery: `query GetOrderPayments($id: ID!) {
  order(id: $id) {
    id
    name
    displayFinancialStatus
    totalPriceSet { shopMoney { amount currencyCode } }
    transactions(first: 20) {
      id
      kind
      status
      gateway
      amountSet { shopMoney { amount currencyCode } }
      createdAt
    }
    refunds(first: 10) {
      id
      note
      createdAt
      totalRefundedSet { shopMoney { amount currencyCode } }
    }
  }
}`,
    graphqlVariables: JSON.stringify({ id: "gid://shopify/Order/5890123455998" }, null, 2),
    keyFields: [
      { field: "order.transactions", meaning: "Trả về mảng trực tiếp (không phải edges/node)" },
      { field: "order.refunds", meaning: "Trả về danh sách refund kèm totalRefundedSet" },
    ],
    mockResponse: {
      data: {
        order: {
          id: "gid://shopify/Order/5890123455998",
          name: "#10419",
          displayFinancialStatus: "PARTIALLY_REFUNDED",
          totalPriceSet: { shopMoney: { amount: "420.00", currencyCode: "USD" } },
          transactions: [
            {
              id: "gid://shopify/OrderTransaction/7200123455998",
              kind: "CAPTURE",
              status: "SUCCESS",
              gateway: "shopify_payments",
              amountSet: { shopMoney: { amount: "420.00", currencyCode: "USD" } },
              createdAt: "2026-12-14T10:12:44Z",
            },
          ],
          refunds: [
            {
              id: "gid://shopify/Refund/9500123401",
              note: "Customer returned 1 bottle due to shipping box damage",
              createdAt: "2026-12-15T08:30:18Z",
              totalRefundedSet: { shopMoney: { amount: "110.00", currencyCode: "USD" } },
            },
          ],
        },
      },
    },
  },
  {
    id: "gql-products",
    title: "Products & Variants (GraphQL)",
    category: "Catalog & Customers",
    kind: "GraphQL",
    method: "POST",
    endpoint: "/admin/api/{version}/graphql.json",
    summary:
      "Template truy vấn sản phẩm, SKU, giá bán và tổng tồn kho theo GraphQL Admin API.",
    requiredScopes: ["read_products"],
    pagination: "GraphQL Cursor (first, after)",
    gotchas: [
      "Từ API 2024-04+, GraphQL là API chính thức duy nhất được khuyến nghị cho Product/Variants (hỗ trợ tối đa 2048 variants).",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-graphql/latest/queries/products",
    graphqlQuery: `query GetProducts($first: Int!) {
  products(first: $first) {
    pageInfo { hasNextPage endCursor }
    edges {
      node {
        id
        title
        handle
        status
        totalInventory
        variants(first: 10) {
          edges {
            node { id sku price inventoryQuantity }
          }
        }
      }
    }
  }
}`,
    graphqlVariables: JSON.stringify({ first: 10 }, null, 2),
    keyFields: [
      { field: "status", meaning: "ACTIVE | DRAFT | ARCHIVED" },
      { field: "totalInventory", meaning: "Tổng tồn kho tất cả variants" },
    ],
    mockResponse: {
      data: {
        products: {
          pageInfo: { hasNextPage: false, endCursor: null },
          edges: [
            {
              node: {
                id: "gid://shopify/Product/88912031",
                title: "Intense Hydrator Lotion 120ml",
                handle: "intense-hydrator-lotion",
                status: "ACTIVE",
                totalInventory: 148,
                variants: {
                  edges: [
                    {
                      node: {
                        id: "gid://shopify/ProductVariant/4412301",
                        sku: "DW-HYD-120",
                        price: "140.00",
                        inventoryQuantity: 148,
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
      },
    },
  },
  {
    id: "gql-customers",
    title: "Customers & Spend Summary (GraphQL)",
    category: "Catalog & Customers",
    kind: "GraphQL",
    method: "POST",
    endpoint: "/admin/api/{version}/graphql.json",
    summary:
      "Lấy danh sách khách hàng kèm số lượng đơn hàng (numberOfOrders) và tổng chi tiêu (amountSpent).",
    requiredScopes: ["read_customers"],
    pagination: "GraphQL Cursor (first, after)",
    gotchas: [
      "numberOfOrders trả về kiểu UnsignedInt64 (dạng string trong JSON).",
    ],
    officialDocUrl: "https://shopify.dev/docs/api/admin-graphql/latest/queries/customers",
    graphqlQuery: `query GetCustomers($first: Int!) {
  customers(first: $first) {
    edges {
      node {
        id
        displayName
        email
        numberOfOrders
        amountSpent { amount currencyCode }
      }
    }
  }
}`,
    graphqlVariables: JSON.stringify({ first: 10 }, null, 2),
    keyFields: [
      { field: "numberOfOrders", meaning: "Tổng số đơn của khách (string)" },
      { field: "amountSpent", meaning: "Tổng tiền khách đã chi tiêu" },
    ],
    mockResponse: {
      data: {
        customers: {
          edges: [
            {
              node: {
                id: "gid://shopify/Customer/710023451",
                displayName: "Emily Chen",
                email: "emily.chen@example.com",
                numberOfOrders: "4",
                amountSpent: { amount: "942.50", currencyCode: "USD" },
              },
            },
          ],
        },
      },
    },
  },
];
