class Solution {
    private int[] prices, pages;

    public int solve(int x, int[] prices, int[] pages) {
        this.prices = prices;
        this.pages = pages;
        return best(0, x);
    }

    private int best(int i, int money) {
        if (i == prices.length) return 0;
        int result = best(i + 1, money);
        if (prices[i] <= money) result = Math.max(result, pages[i] + best(i + 1, money - prices[i]));
        return result;
    }
}
