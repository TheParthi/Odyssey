import java.util.*;

class Solution {
    public boolean[] solve(Op[] ops) {
        TwoSum sums = new TwoSum();
        List<Boolean> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("add")) {
                sums.add(o.a1);
            } else {
                out.add(sums.find(o.a1));
            }
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) {
            res[i] = out.get(i);
        }
        return res;
    }
}

class TwoSum {
    private final List<Integer> nums = new ArrayList<>();

    void add(int number) {
        nums.add(number);
    }

    boolean find(int value) {
        for (int i = 0; i < nums.size(); i++) {
            for (int j = i + 1; j < nums.size(); j++) {
                if ((long) nums.get(i) + nums.get(j) == value) {
                    return true;
                }
            }
        }
        return false;
    }
}
