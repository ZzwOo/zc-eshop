<template>
  <div class="main-content">
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-row>
        <el-input v-model="searchForm.nickname" placeholder="昵称" clearable @keydown.enter.native="search()" />
        <el-button type="success" @click="search()">查找</el-button>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="dataListLoading" border>
      <el-table-column type="index" label="序号" width="50" />
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="openid" label="OpenID" show-overflow-tooltip />
      <el-table-column prop="nickname" label="昵称" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="points_balance" label="积分余额" />
      <el-table-column prop="is_admin" label="管理员">
        <template slot-scope="scope">{{scope.row.is_admin==1?'是':'否'}}</template>
      </el-table-column>
      <el-table-column prop="status" label="状态">
        <template slot-scope="scope">{{scope.row.status==1?'正常':'禁用'}}</template>
      </el-table-column>
      <el-table-column label="操作" width="100">
        <template slot-scope="scope">
          <el-button type="success" size="small" @click="viewHandler(scope.row)">查看</el-button>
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

    <el-dialog title="用户详情" :visible.sync="dialogVisible" width="500px">
      <el-form :model="currentRow" label-width="100px">
        <el-form-item label="ID"><el-input v-model="currentRow.id" disabled /></el-form-item>
        <el-form-item label="OpenID"><el-input v-model="currentRow.openid" disabled /></el-form-item>
        <el-form-item label="昵称"><el-input v-model="currentRow.nickname" disabled /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="currentRow.phone" disabled /></el-form-item>
        <el-form-item label="积分余额"><el-input v-model="currentRow.points_balance" disabled /></el-form-item>
        <el-form-item label="管理员"><el-input :value="currentRow.is_admin==1?'是':'否'" disabled /></el-form-item>
        <el-form-item label="状态"><el-input :value="currentRow.status==1?'正常':'禁用'" disabled /></el-form-item>
      </el-form>
      <span slot="footer"><el-button @click="dialogVisible=false">关闭</el-button></span>
    </el-dialog>
  </div>
</template>

<script>
export default {
  data() {
    return {
      searchForm: { nickname: '' },
      dataList: [],
      pageIndex: 1,
      pageSize: 10,
      totalPage: 0,
      dataListLoading: false,
      dialogVisible: false,
      currentRow: {}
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
      const params = {
        page: this.pageIndex,
        limit: this.pageSize,
        sort: 'id',
        order: 'desc'
      }
      if (this.searchForm.nickname) {
        params.nickname = '%' + this.searchForm.nickname + '%'
      }
      this.$http({ url: 'users/page', method: 'get', params }).then(({ data }) => {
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
