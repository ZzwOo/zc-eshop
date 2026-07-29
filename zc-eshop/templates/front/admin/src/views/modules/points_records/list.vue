<template>
  <div class="main-content">
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-row>
        <el-input v-model="searchForm.user_id" placeholder="用户ID" clearable @keydown.enter.native="search()" />
        <el-button type="success" @click="search()">查找</el-button>
        <el-button type="primary" @click="grantDialogVisible=true">发放积分</el-button>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="dataListLoading" border>
      <el-table-column type="index" label="序号" width="50" />
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="user_id" label="用户ID" />
      <el-table-column prop="type" label="类型" />
      <el-table-column prop="points" label="积分" />
      <el-table-column prop="reason" label="原因" show-overflow-tooltip />
      <el-table-column prop="balance_after" label="变动后余额" />
      <el-table-column prop="related_order_id" label="关联订单ID" />
      <el-table-column prop="addtime" label="时间" />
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

    <el-dialog title="发放积分" :visible.sync="grantDialogVisible" width="400px" @close="grantForm={user_id:'',points:'',reason:'管理员发放'}">
      <el-form :model="grantForm" label-width="80px">
        <el-form-item label="用户ID"><el-input type="number" v-model="grantForm.user_id" /></el-form-item>
        <el-form-item label="积分"><el-input type="number" v-model="grantForm.points" /></el-form-item>
        <el-form-item label="原因"><el-input v-model="grantForm.reason" /></el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="grantDialogVisible=false">取消</el-button>
        <el-button type="primary" @click="grantHandler">确认发放</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { pointsGrant } from '@/api/index'
export default {
  data() {
    return {
      searchForm: { user_id: '' },
      dataList: [],
      pageIndex: 1,
      pageSize: 10,
      totalPage: 0,
      dataListLoading: false,
      grantDialogVisible: false,
      grantForm: { user_id: '', points: '', reason: '管理员发放' }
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
      if (this.searchForm.user_id) params.user_id = this.searchForm.user_id
      this.$http({ url: 'points_records/page', method: 'get', params }).then(({ data }) => {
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
    grantHandler() {
      const data = {
        user_id: Number(this.grantForm.user_id),
        points: Number(this.grantForm.points),
        reason: this.grantForm.reason
      }
      pointsGrant(data).then(({ data }) => {
        if (data && data.code === 0) {
          this.$message.success('发放成功')
          this.grantDialogVisible = false
          this.grantForm = { user_id: '', points: '', reason: '管理员发放' }
          this.search()
        } else {
          this.$message.error(data.msg)
        }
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
