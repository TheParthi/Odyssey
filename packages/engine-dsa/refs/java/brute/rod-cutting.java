import java.util.*;

class Solution {
    private int[] price;

    private int f(int i, int rem) {
        if (i == 0) return rem * price[0];
        int r = f(i - 1, rem);
        if ((i + 1) <= rem) r = Math.max(r, price[i] + f(i, rem - (i + 1)));
        return r;
    }

    public int solve(int[] price) {
        this.price = price;
        return (int) f(price.length - 1, price.length);
    }
}
