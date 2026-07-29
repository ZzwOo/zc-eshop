const menu = {
    list() {
        return [{
            "backMenu": [
                {
                    "child": [
                        {
                            "allButtons": ["查看"],
                            "appFrontIcon": "cuIcon-people",
                            "buttons": ["查看"],
                            "menu": "小程序用户",
                            "menuJump": "列表",
                            "tableName": "users"
                        }
                    ],
                    "menu": "用户管理"
                },
                {
                    "child": [
                        {
                            "allButtons": ["新增", "查看", "修改", "删除"],
                            "appFrontIcon": "cuIcon-goods",
                            "buttons": ["新增", "查看", "修改", "删除"],
                            "menu": "权益商品",
                            "menuJump": "列表",
                            "tableName": "rewards"
                        }
                    ],
                    "menu": "权益管理"
                },
                {
                    "child": [
                        {
                            "allButtons": ["查看"],
                            "appFrontIcon": "cuIcon-moneybag",
                            "buttons": ["查看"],
                            "menu": "积分记录",
                            "menuJump": "列表",
                            "tableName": "points_records"
                        }
                    ],
                    "menu": "积分管理"
                },
                {
                    "child": [
                        {
                            "allButtons": ["查看", "核销", "退款"],
                            "appFrontIcon": "cuIcon-ticket",
                            "buttons": ["查看", "核销", "退款"],
                            "menu": "订单管理",
                            "menuJump": "列表",
                            "tableName": "orders"
                        }
                    ],
                    "menu": "订单管理"
                },
                {
                    "child": [
                        {
                            "allButtons": ["新增", "查看", "修改", "删除"],
                            "appFrontIcon": "cuIcon-pic",
                            "buttons": ["新增", "查看", "修改", "删除"],
                            "menu": "轮播图管理",
                            "menuJump": "列表",
                            "tableName": "banners"
                        }
                    ],
                    "menu": "系统管理"
                }
            ],
            "frontMenu": [],
            "hasBackLogin": "是",
            "hasBackRegister": "否",
            "hasFrontLogin": "否",
            "hasFrontRegister": "否",
            "roleName": "管理员",
            "tableName": "admin_user"
        }]
    }
}
export default menu;
