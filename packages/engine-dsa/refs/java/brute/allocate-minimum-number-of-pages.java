import java.util.*;

class Solution {
    private int[] pages;

    private int best(int start, int left) {
        if (left == 1) {
            int rest = 0;
            for (int i = start; i < pages.length; i++) rest += pages[i];
            return rest;
        }
        int answer = Integer.MAX_VALUE;
        int run = 0;
        for (int end = start; end <= pages.length - left; end++) {
            run += pages[end];
            int worst = Math.max(run, best(end + 1, left - 1));
            answer = Math.min(answer, worst);
        }
        return answer;
    }

    public int solve(int[] pages, int m) {
        if (m > pages.length) return -1;
        this.pages = pages;
        return best(0, m);
    }
}
