var API_URL = "https://M01027961-after-school.onrender.com";
if (location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.protocol === "file:") {
  API_URL = "http://localhost:3000";
}

var app = Vue.createApp({

  data: function () {
    return {
      sitename: "After School Club",
      lessons: [],
      teachers: [],
      cart: [],
      showCart: false,

      sortAttribute: "topic",
      sortOrder: "asc",

      searchText: "",
      searchResults: null,

      selectedTeacher: null,

      name: "",
      phone: "",
      orderMessage: "",
      errorMessage: ""
    };
  },

  computed: {

    lessonsToShow: function () {
      var list = [];

      for (var i = 0; i < this.lessons.length; i++) {
        var lesson = this.lessons[i];

        if (this.searchResults !== null && !this.searchResults.includes(lesson._id)) {
          continue;
        }

        if (this.selectedTeacher !== null && !this.selectedTeacher.lessonIDs.includes(lesson._id)) {
          continue;
        }

        list.push(lesson);
      }

      var attribute = this.sortAttribute;
      var order = this.sortOrder;

      list.sort(function (a, b) {
        var valueA = a[attribute];
        var valueB = b[attribute];

        if (typeof valueA === "string") {
          valueA = valueA.toLowerCase();
          valueB = valueB.toLowerCase();
        }

        if (valueA < valueB) {
          if (order === "asc") {
            return -1;
          } else {
            return 1;
          }
        } else if (valueA > valueB) {
          if (order === "asc") {
            return 1;
          } else {
            return -1;
          }
        } else {
          return 0;
        }
      });

      return list;
    },

    cartTotal: function () {
      var total = 0;
      for (var i = 0; i < this.cart.length; i++) {
        total = total + this.cart[i].price;
      }
      return total;
    },

    nameIsValid: function () {
      return /^[A-Za-z ]+$/.test(this.name);
    },

    phoneIsValid: function () {
      return /^[0-9]+$/.test(this.phone);
    },

    canCheckout: function () {
      if (this.nameIsValid && this.phoneIsValid && this.cart.length > 0) {
        return true;
      } else {
        return false;
      }
    }
  },

  methods: {

    loadLessons: function () {
      var self = this;
      fetch(API_URL + "/lessons")
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          self.lessons = data;
        })
        .catch(function (error) {
          self.errorMessage = "Could not load the lessons: " + error.message;
        });
    },

    loadTeachers: function () {
      var self = this;
      fetch(API_URL + "/teachers")
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          self.teachers = data;
        });
    },

    clearSearch: function () {
      this.searchText = "";
      this.searchResults = null;
    },

    searchLessons: function () {
      var self = this;

      if (this.searchText === "") {
        this.searchResults = null;
        return;
      }

      fetch(API_URL + "/search?q=" + encodeURIComponent(this.searchText))
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          var ids = [];
          for (var i = 0; i < data.length; i++) {
            ids.push(data[i]._id);
          }
          self.searchResults = ids;
        });
    },

    imageUrl: function (lesson) {
      return API_URL + "/images/" + lesson.image;
    },

    addToCart: function (lesson) {
      if (lesson.space > 0) {
        this.cart.push(lesson);
        lesson.space = lesson.space - 1;
        this.orderMessage = "";
      }
    },

    removeFromCart: function (index) {
      var lesson = this.cart[index];
      lesson.space = lesson.space + 1;
      this.cart.splice(index, 1);
    },

    toggleCart: function () {
      if (this.showCart === true) {
        this.showCart = false;
      } else {
        this.showCart = true;
      }
    },

    checkout: function () {
      var self = this;

      var lessonIDs = [];
      for (var i = 0; i < this.cart.length; i++) {
        lessonIDs.push(this.cart[i]._id);
      }

      var newOrder = {
        name: this.name,
        phone: this.phone,
        lessonIDs: lessonIDs,
        spaces: this.cart.length
      };

      fetch(API_URL + "/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder)
      })
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {

          for (var i = 0; i < self.cart.length; i++) {
            var lesson = self.cart[i];
            fetch(API_URL + "/lessons/" + lesson._id, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ space: lesson.space })
            });
          }

          self.orderMessage = "Thank you " + self.name + ", your order has been submitted!";
          self.cart = [];
          self.name = "";
          self.phone = "";
        })
        .catch(function (error) {
          self.errorMessage = "Checkout failed: " + error.message;
        });
    }
  },

  mounted: function () {
    this.loadLessons();
    this.loadTeachers();
  }
});

app.mount("#app");
