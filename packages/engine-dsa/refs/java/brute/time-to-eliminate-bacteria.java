import java.util.*;

class Solution {
    private int splitTime;

    public int solve(int[] timeReq, int splitTime) {
        this.splitTime = splitTime;
        List<Integer> list = new ArrayList<>();
        for (int x : timeReq) list.add(x);
        return best(list);
    }

    private int best(List<Integer> list) {
        if (list.size() == 1) return list.get(0);
        int answer = Integer.MAX_VALUE;
        for (int i = 0; i < list.size(); i++) {
            for (int j = i + 1; j < list.size(); j++) {
                List<Integer> rest = new ArrayList<>();
                for (int k = 0; k < list.size(); k++) if (k != i && k != j) rest.add(list.get(k));
                rest.add(Math.max(list.get(i), list.get(j)) + splitTime);
                answer = Math.min(answer, best(rest));
            }
        }
        return answer;
    }
}
