import java.util.*;

class Solution {
    public int solve(int[] pages, int students) {
        if (students > pages.length) return -1;
        for (int cap = Arrays.stream(pages).max().getAsInt(); ; cap++) {
            int count = 1, load = 0;
            for (int p : pages) {
                if (load + p > cap) {
                    count++;
                    load = p;
                } else load += p;
            }
            if (count <= students) return cap;
        }
    }
}
