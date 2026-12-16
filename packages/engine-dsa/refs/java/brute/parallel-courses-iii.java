import java.util.*;

class Solution {
    private List<List<Integer>> prereqs;
    private int[] time;

    private int finish(int course) {
        int start = 0;
        for (int before : prereqs.get(course)) start = Math.max(start, finish(before));
        return start + time[course - 1];
    }

    public int solve(int n, int[][] relations, int[] time) {
        this.time = time;
        prereqs = new ArrayList<>();
        for (int i = 0; i <= n; i++) prereqs.add(new ArrayList<>());
        for (int[] r : relations) prereqs.get(r[1]).add(r[0]);
        int answer = 0;
        for (int c = 1; c <= n; c++) answer = Math.max(answer, finish(c));
        return answer;
    }
}
