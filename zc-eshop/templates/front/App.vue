<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
			// 检查本地 token，但不在启动时强制跳转登录，由页面按需触发
			const token = uni.getStorageSync("token")
			if (!token) {
				console.log('未登录')
			}
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style lang="scss">
	@import "/colorui/main.css";
	@import "/colorui/icon.css";
	/*每个页面公共css */
 	@import "/assets/css/style.scss";
	
	/* #ifndef MP-WEIXIN */
	@import url("https://at.alicdn.com/t/c/font_4097802_w9071sf3dx.css");
	/* #endif*/
	/* #ifdef MP-WEIXIN */
	@import "@/colorui/font/iconfont.css";
	/* #endif */
	
	* {
		box-sizing: border-box;
	}
	button::after{
		border: none;
	}
	view, form, scroll-view, swiper, button, input, textarea, label, navigator, image {
	    box-sizing: border-box;
	}
</style>
