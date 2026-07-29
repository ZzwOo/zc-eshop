<template>
  <div class="main-content">
    <el-form :inline="true" :model="searchForm" class="search-form">
      <el-row>
        <el-button type="primary" @click="addOrUpdateHandler()">新增</el-button>
      </el-row>
    </el-form>

    <el-table :data="dataList" v-loading="dataListLoading" border>
      <el-table-column type="index" label="序号" width="50" />
      <el-table-column prop="id" label="ID" />
      <el-table-column prop="image" label="图片">
        <template slot-scope="scope">
          <img v-if="scope.row.image" :src="scope.row.image" style="width:100px;height:60px;object-fit:cover" />
          <span v-else>无图片</span>
        </template>
      </el-table-column>
      <el-table-column prop="link" label="链接" show-overflow-tooltip />
      <el-table-column prop="sort_order" label="排序" />
      <el-table-column prop="status" label="状态">
        <template slot-scope="scope">{{scope.row.status==1?'启用':'禁用'}}</template>
      </el-table-column>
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
      <el-form :model="form" label-width="100px">
        <el-form-item label="图片URL"><el-input v-model="form.image" /></el-form-item>
        <el-form-item label="链接"><el-input v-model="form.link" /></el-form-item>
        <el-form-item label="状态">
          <el-radio v-model="form.status" :label="1">启用</el-radio>
          <el-radio v-model="form.status" :label="0">禁用</el-radio>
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
      searchForm: {},
      dataList: [],
      pageIndex: 1,
      pageSize: 10,
      totalPage: 0,
      dataListLoading: false,
      dialogVisible: false,
      dialogTitle: '新增轮播图',
      form: { image: '', link: '', status: 1, sort_order: 0 }
    }
  },
  created() {
    this.getDataList()
  },
  methods: {
    getDataList() {
      this.dataListLoading = true
      const params = { page: this.pageIndex, limit: this.pageSize, sort: 'sort_order', order: 'asc' }
      this.$http({ url: 'banners/page', method: 'get', params }).then(({ data }) => {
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
        this.dialogTitle = '修改轮播图'
        this.form = { ...row }
      } else {
        this.dialogTitle = '新增轮播图'
        this.resetForm()
      }
      this.dialogVisible = true
    },
    saveHandler() {
      const data = { ...this.form }
      data.sort_order = Number(data.sort_order)
      const url = data.id ? 'banners/update' : 'banners/save'
      this.$http({ url, method: 'post', data }).then(({ data }) => {
        if (data && data.code === 0) {
          this.$message.success('保存成功')
          this.dialogVisible = false
          this.getDataList()
        } else {
          this.$message.error(data.msg)
        }
      })
    },
    deleteHandler(id) {
      this.$confirm('确定删除?', '提示', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }).then(() => {
        this.$http({ url: 'banners/delete', method: 'post', data: [id] }).then(({ data }) => {
          if (data && data.code === 0) {
            this.$message.success('删除成功')
            this.getDataList()
          } else {
            this.$message.error(data.msg)
          }
        })
      })
    },
    resetForm() {
      this.form = { image: '', link: '', status: 1, sort_order: 0 }
    }
  }
}
</script>

<style lang="scss" scoped>
.main-content { padding: 20px; }
.search-form { margin-bottom: 20px; }
.el-pagination { margin-top: 20px; }
</style>
