<template>
  <div class="main-content">
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-row>
        <el-input v-model="searchForm.order_no" placeholder="订单号" clearable @keydown.enter.native="search()" />
        <el-input v-model="searchForm.reward_title" placeholder="权益标题" clearable @keydown.enter.native="search()" />
        <el-button type="success" @click="search()">查找</el-button>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="dataListLoading" border>
      <el-table-column type="index" label="序号" width="50" />
      <el-table-column prop="order_no" label="订单号" />
      <el-table-column prop="type" label="类型" />
      <el-table-column prop="reward_title" label="权益标题" />
      <el-table-column prop="points_amount" label="积分" />
      <el-table-column prop="cash_amount" label="现金（分）" />
      <el-table-column prop="status" label="状态">
        <template slot-scope="scope">{{statusMap[scope.row.status] || scope.row.status}}</template>
      </el-table-column>
      <el-table-column prop="redeem_code" label="兑换码" />
      <el-table-column prop="partner" label="门店/合作伙伴" />
      <el-table-column prop="addtime" label="下单时间" />
      <el-table-column label="操作" width="200">
        <template slot-scope="scope">
          <el-button type="success" size="small" @click="viewHandler(scope.row)">查看</el-button>
          <el-button v-if="scope.row.status=='paid'" type="primary" size="small" @click="verifyHandler(scope.row)">核销</el-button>
          <el-button v-if="scope.row.status=='paid' || scope.row.status=='verified'" type="danger" size="small" @click="refundHandler(scope.row)">退款</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      @size-change="sizeChangeHandle"
      @current-change="currentChangeHandle"
      :current-page="pageIndex"
      :page-sizes="[10, 20, 30, 50]"
      :page-size="pageSize"
      layout="prev, pager, next, jumper"
      :total="totalPage"
    ></el-pagination>

    <el-dialog title="订单详情" :visible.sync="dialogVisible" width="500px">
      <el-form :model="currentRow" label-width="100px">
        <el-form-item label="订单号"><el-input v-model="currentRow.order_no" disabled /></el-form-item>
        <el-form-item label="类型"><el-input v-model="currentRow.type" disabled /></el-form-item>
        <el-form-item label="权益"><el-input v-model="currentRow.reward_title" disabled /></el-form-item>
        <el-form-item label="积分"><el-input v-model="currentRow.points_amount" disabled /></el-form-item>
        <el-form-item label="现金"><el-input v-model="currentRow.cash_amount" disabled /></el-form-item>
        <el-form-item label="状态"><el-input :value="statusMap[currentRow.status]" disabled /></el-form-item>
        <el-form-item label="兑换码"><el-input v-model="currentRow.redeem_code" disabled /></el-form-item>
        <el-form-item label="门店"><el-input v-model="currentRow.partner" disabled /></el-form-item>
      </el-form>
      <span slot="footer"><el-button @click="dialogVisible=false">关闭</el-button></span>
    </el-dialog>
  </div>
</template>

<script>
import { ordersVerify, ordersRefund } from '@/api/index'
export default {
  data() {
    return {
      searchForm: { order_no: '', reward_title: '' },
      dataList: [],
      pageIndex: 1,
      pageSize: 10,
      totalPage: 0,
      dataListLoading: false,
      dialogVisible: false,
      currentRow: {},
      statusMap: { pending: '待支付', paid: '已支付', verified: '已核销', cancelled: '已取消', refunded: '已退款' }
    }
  },
  created() {
    this.getDataList()
  },
  methods: {
    search() {
      this.pageIndex = 1
      this.getDataList()
    },
    getDataList() {
      this.dataListLoading = true
      const params = { page: this.pageIndex, limit: this.pageSize, sort: 'id', order: 'desc' }
      if (this.searchForm.order_no) params.order_no = '%' + this.searchForm.order_no + '%'
      if (this.searchForm.reward_title) params.reward_title = '%' + this.searchForm.reward_title + '%'
      this.$http({ url: 'orders/page', method: 'get', params }).then(({ data }) => {
        if (data && data.code === 0) {
          this.dataList = data.data.list
          this.totalPage = data.data.total
        } else {
          this.dataList = []
          this.totalPage = 0
        }
        this.dataListLoading = false
      })
    },
    sizeChangeHandle(val) {
      this.pageSize = val
      this.pageIndex = 1
      this.getDataList()
    },
    currentChangeHandle(val) {
      this.pageIndex = val
      this.getDataList()
    },
    viewHandler(row) {
      this.currentRow = { ...row }
      this.dialogVisible = true
    },
    verifyHandler(row) {
      if (!row.redeem_code) return
      this.$confirm('确定核销该订单?', '提示', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
        ordersVerify({ redeem_code: row.redeem_code }).then(({ data }) => {
          if (data && data.code === 0) {
            this.$message.success('核销成功')
            this.search()
          } else {
            this.$message.error(data.msg)
          }
        })
      })
    },
    refundHandler(row) {
      this.$confirm('确定退款?', '提示', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
        ordersRefund({ id: row.id }).then(({ data }) => {
          if (data && data.code === 0) {
            this.$message.success('退款成功')
            this.search()
          } else {
            this.$message.error(data.msg)
          }
        })
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.main-content { padding: 20px; }
.search-form { margin-bottom: 20px; }
.search-form .el-input { width: 200px; margin-right: 10px; }
.el-pagination { margin-top: 20px; }
</style>
