import java.util.*;

class Solution {
    private int[] cost;

    private int pay(int i) {
        if (i >= cost.length) return 0;
        int one = pay(i + 1);
        int two = pay(i + 2);
        return cost[i] + Math.min(one, two);
    }

    public int solve(int[] cost) {
        this.cost = cost;
        return Math.min(pay(0), pay(1));
    }
}
