import java.util.*;

class Solution {
    private double[] prob;
    private int target;
    private double[][] memo;

    public double solve(double[] prob, int target) {
        this.prob = prob;
        this.target = target;
        memo = new double[prob.length][prob.length + 1];
        for (double[] row : memo) Arrays.fill(row, -1);
        return toss(0, 0);
    }

    private double toss(int i, int heads) {
        if (i == prob.length) return heads == target ? 1 : 0;
        if (memo[i][heads] != -1) return memo[i][heads];
        memo[i][heads] = prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads);
        return memo[i][heads];
    }
}
