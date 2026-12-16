class Solution {
    public Result[] solve(int count) {
        Result[] made = new Result[count];
        for (int k = 0; k < count; k++) {
            Result s = new Result();
            s.age = 0;
            made[k] = s;
        }
        return made;
    }
}
