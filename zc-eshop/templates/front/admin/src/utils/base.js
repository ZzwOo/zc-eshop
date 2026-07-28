const base = {
    get() {
        return {
            url : "http://localhost:8080/zc-eshop/",
            name: "zc-eshop",
            // 退出到首页链接
            indexUrl: 'http://localhost:8080/front/h5/index.html'
        };
    },
    getProjectName(){
        return {
            projectName: "转厝商城"
        } 
    }
}
export default base
