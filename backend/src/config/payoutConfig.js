
const payoutMethods = [
    {
        method: "UPI",
        name: "UPI Transfer",
        currency: "INR",
        options: [
            { optionId: "upi_10", name: "₹10", payoutValue: 10, requiredVEs: 2400 },
            { optionId: "upi_25", name: "₹25", payoutValue: 25, requiredVEs: 5800 },
            { optionId: "upi_50", name: "₹50", payoutValue: 50, requiredVEs: 10000 },
            { optionId: "upi_100", name: "₹100", payoutValue: 100, requiredVEs: 19500 },
            { optionId: "upi_150", name: "₹150", payoutValue: 150, requiredVEs: 28500 },
            { optionId: "upi_300", name: "₹300", payoutValue: 300, requiredVEs: 52500 },
            { optionId: "upi_500", name: "₹500", payoutValue: 500, requiredVEs: 80500 },
            { optionId: "upi_1000", name: "₹1000", payoutValue: 1000, requiredVEs: 150000 }
        ]
    },
    {
        method: "GIFT_CARD",
        name: "Gift Cards",
        currency: "INR",
        options: [
            { optionId: "amazon_gift_card", name: "Amazon Gift Card", enabled: false },
            { optionId: "google_play_gift_card", name: "Google Play Gift Card", enabled: false }
        ]
    },
    {
        method: "PAYPAL",
        name: "PayPal Transfer",
        currency: "USD",
        options: []
    }
];

module.exports = { payoutMethods };
