import java.util.*;

class Solution {
    int[][] jobs;
    long best(int i, long free) {
        if (i == jobs.length) return 0;
        long skip = best(i + 1, free);
        long take = 0;
        if (jobs[i][0] >= free) take = jobs[i][2] + best(i + 1, (long) jobs[i][1] + 1);
        return Math.max(skip, take);
    }
    public int solve(int[][] contracts) {
        jobs = contracts.clone();
        Arrays.sort(jobs, (a, b) -> Integer.compare(a[0], b[0]));
        return (int) best(0, 1);
    }
}
