import java.util.*;

class Solution {
    private double[] prob;
    private int target;

    public double solve(double[] prob, int target) {
        this.prob = prob;
        this.target = target;
        return toss(0, 0);
    }

    private double toss(int i, int heads) {
        if (i == prob.length) return heads == target ? 1 : 0;
        return prob[i] * toss(i + 1, heads + 1) + (1 - prob[i]) * toss(i + 1, heads);
    }
}
