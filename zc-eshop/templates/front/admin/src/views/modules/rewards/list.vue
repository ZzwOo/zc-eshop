<template>
  <div class="main-content">
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-row>
        <el-input v-model="searchForm.title" placeholder="标题" clearable @keydown.enter.native="search()" />
        <el-button type="success" @click="search()">查找</el-button>
        <el-button type="primary" @click="addOrUpdateHandler()">新增</el-button>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="dataListLoading" border>
      <el-table-column type="index" label="序号" width="50" />
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="points_price" label="积分价" />
      <el-table-column prop="cash_price" label="现金价（分）" />
      <el-table-column prop="stock" label="库存" />
      <el-table-column prop="status" label="状态">
        <template slot-scope="scope">{{scope.row.status==1?'上架':'下架'}}</template>
      </el-table-column>
      <el-table-column prop="sort_order" label="排序" />
      <el-table-column label="操作" width="200">
        <template slot-scope="scope">
          <el-button type="success" size="small" @click="addOrUpdateHandler(scope.row)">修改</el-button>
          <el-button type="danger" size="small" @click="deleteHandler(scope.row.id)">删除</el-button>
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

    <el-dialog :title="dialogTitle" :visible.sync="dialogVisible" width="600px" @close="resetForm">
      <el-form :model="form" label-width="120px">
        <el-form-item label="标题"><el-input v-model="form.title" /></el-form-item>
        <el-form-item label="描述"><el-input type="textarea" v-model="form.description" /></el-form-item>
        <el-form-item label="图片URL"><el-input v-model="form.image" /></el-form-item>
        <el-form-item label="积分价"><el-input type="number" v-model="form.points_price" /></el-form-item>
        <el-form-item label="现金价（分）"><el-input type="number" v-model="form.cash_price" /></el-form-item>
        <el-form-item label="库存"><el-input type="number" v-model="form.stock" /></el-form-item>
        <el-form-item label="状态">
          <el-radio v-model="form.status" :label="1">上架</el-radio>
          <el-radio v-model="form.status" :label="0">下架</el-radio>
        </el-form-item>
        <el-form-item label="排序"><el-input type="number" v-model="form.sort_order" /></el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button type="primary" @click="saveHandler">保存</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
export default {
  data() {
    return {
      searchForm: { title: '' },
      dataList: [],
      pageIndex: 1,
      pageSize: 10,
      totalPage: 0,
      dataListLoading: false,
      dialogVisible: false,
      dialogTitle: '新增权益',
      form: {
        title: '', description: '', image: '', points_price: 0, cash_price: 0, stock: 0, status: 1, sort_order: 0
      }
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
      if (this.searchForm.title) params.title = '%' + this.searchForm.title + '%'
      this.$http({ url: 'rewards/page', method: 'get', params }).then(({ data }) => {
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
    addOrUpdateHandler(row) {
      if (row && row.id) {
        this.dialogTitle = '修改权益'
        this.form = { ...row }
      } else {
        this.dialogTitle = '新增权益'
        this.resetForm()
      }
      this.dialogVisible = true
    },
    saveHandler() {
      const data = { ...this.form }
      data.points_price = Number(data.points_price)
      data.cash_price = Number(data.cash_price)
      data.stock = Number(data.stock)
      data.sort_order = Number(data.sort_order)
      const url = data.id ? 'rewards/update' : 'rewards/save'
      this.$http({ url, method: 'post', data }).then(({ data }) => {
        if (data && data.code === 0) {
          this.$message.success('保存成功')
          this.dialogVisible = false
          this.search()
        } else {
          this.$message.error(data.msg)
        }
      })
    },
    deleteHandler(id) {
      this.$confirm('确定删除?', '提示', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
        this.$http({ url: 'rewards/delete', method: 'post', data: [id] }).then(({ data }) => {
          if (data && data.code === 0) {
            this.$message.success('删除成功')
            this.search()
          } else {
            this.$message.error(data.msg)
          }
        })
      })
    },
    resetForm() {
      this.form = { title: '', description: '', image: '', points_price: 0, cash_price: 0, stock: 0, status: 1, sort_order: 0 }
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
