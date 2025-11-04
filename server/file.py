import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

# Set random seed for reproducibility
np.random.seed(42)
random.seed(42)

# Create a comprehensive test dataset with various data quality issues
data = {
    'employee_id': [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
        11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        21, 22, 23, 24, 25,
        # Duplicate rows (exact same data)
        5, 12, 18
    ],
    
    'name': [
        'John Doe', 'jane smith', 'MIKE JOHNSON', '  Sarah Wilson  ', 'David Brown',
        'Lisa Davis', 'robert miller', 'JENNIFER GARCIA', 'Christopher Lee', 'Amanda Taylor',
        'matthew anderson', 'JESSICA THOMAS', 'Daniel Jackson', 'emily white', 'JOSHUA HARRIS',
        'Ashley Martin', 'andrew thompson', 'SAMANTHA GARCIA', 'Ryan Clark', 'MICHELLE LEWIS',
        'Kevin Moore', 'laura taylor', 'STEVEN WILSON', 'Nicole Rodriguez', 'Brandon Martinez',
        # Duplicates (same names as row 5, 12, 18)
        'David Brown', 'JESSICA THOMAS', 'SAMANTHA GARCIA'
    ],
    
    'age': [
        28, 34, np.nan, 29, 45,
        31, 'thirty-eight', 42, 26, np.nan,
        35, 27, np.nan, 41, 33,
        29, 'forty-two', 36, 25, 39,
        32, np.nan, 44, 30, 37,
        # Duplicates
        45, 27, 36
    ],
    
    'salary': [
        50000, '65000', 75000, np.nan, '85,000',
        70000, 55000, np.nan, 60000, '78,500',
        82000, np.nan, 68000, 72000, '90,000',
        58000, 77000, np.nan, 63000, 71000,
        '67,500', 74000, 83000, np.nan, 79000,
        # Duplicates
        '85,000', np.nan, np.nan
    ],
    
    'department': [
        'Sales', 'sales', 'MARKETING', '  IT  ', 'HR',
        'Finance', 'SALES', 'marketing', 'IT', '  hr  ',
        'FINANCE', 'Sales', '  MARKETING  ', 'it', 'HR',
        'finance', 'Sales', 'MARKETING', '  IT  ', 'hr',
        'SALES', 'marketing', 'Finance', 'IT', '  HR  ',
        # Duplicates
        'HR', 'FINANCE', 'MARKETING'
    ],
    
    'hire_date': [
        '2020-01-15', '15/03/2019', '2021-07-22', 'March 10, 2020', '2018-12-05',
        '25/08/2021', '2019-11-30', 'January 5, 2022', '2020-09-18', '12/04/2021',
        '2022-02-28', 'June 14, 2019', '08/07/2020', '2021-10-03', 'December 1, 2018',
        '16/05/2022', '2019-08-27', 'April 20, 2021', '2020-06-12', '23/09/2019',
        '2021-03-08', 'November 15, 2020', '05/01/2022', '2019-04-30', 'February 18, 2021',
        # Duplicates
        '2018-12-05', 'June 14, 2019', 'April 20, 2021'
    ],
    
    'email': [
        'john.doe@company.com', 'jane.smith@COMPANY.COM', 'mike.johnson@company.com', 
        '  sarah.wilson@company.com  ', 'david.brown@Company.com',
        'lisa.davis@company.com', 'ROBERT.MILLER@company.com', 'jennifer.garcia@COMPANY.COM',
        'christopher.lee@company.com', '  amanda.taylor@Company.com  ',
        'matthew.anderson@company.com', 'jessica.thomas@COMPANY.COM', 'daniel.jackson@company.com',
        'emily.white@Company.com', 'JOSHUA.HARRIS@company.com', 'ashley.martin@company.com',
        'andrew.thompson@COMPANY.COM', 'samantha.garcia@Company.com', '  ryan.clark@company.com  ',
        'michelle.lewis@COMPANY.COM', 'kevin.moore@company.com', 'laura.taylor@Company.com',
        'STEVEN.WILSON@company.com', 'nicole.rodriguez@COMPANY.COM', '  brandon.martinez@company.com  ',
        # Duplicates
        'david.brown@Company.com', 'jessica.thomas@COMPANY.COM', 'samantha.garcia@Company.com'
    ],
    
    'performance_score': [
        4.2, '3.8', 4.5, np.nan, '4.1',
        3.9, 4.7, np.nan, '4.3', 3.6,
        '4.8', 4.0, np.nan, '3.7', 4.4,
        '4.6', 3.5, 4.9, np.nan, '4.2',
        3.8, '4.1', 4.3, np.nan, '4.0',
        # Duplicates
        '4.1', 4.0, 4.9
    ],
    
    'is_active': [
        'Yes', 'yes', 'YES', 'No', 'TRUE',
        'False', 'Y', 'N', '1', '0',
        'true', 'FALSE', 'Yes', 'no', 'YES',
        'False', 'y', 'N', '1', 'false',
        'Yes', 'TRUE', 'No', '0', 'yes',
        # Duplicates
        'TRUE', 'FALSE', 'N'
    ]
}

# Create DataFrame
df = pd.DataFrame(data)

# Add some additional data quality issues
# Make some numeric columns have mixed types by design
df.loc[3, 'employee_id'] = '004'  # String version of number
df.loc[7, 'employee_id'] = 'EMP008'  # Invalid format
df.loc[15, 'salary'] = 'Not Available'  # Invalid salary

# Add some extreme outliers
df.loc[2, 'age'] = 150  # Unrealistic age
df.loc[9, 'salary'] = 500000  # Very high salary (but possible)

# Create the Excel file
output_file = 'test_employee_data.xlsx'
df.to_excel(output_file, index=False)

print(f"Test dataset created: {output_file}")
print(f"Dataset shape: {df.shape}")
print("\nData Quality Issues Included:")
print("1. Missing values (NaN) in age, salary, performance_score")
print("2. Inconsistent text formats (mixed case, extra spaces)")
print("3. Mixed data types (numbers as strings, strings with commas)")
print("4. Duplicate rows (complete duplicates)")
print("5. Inconsistent date formats")
print("6. Inconsistent boolean representations")
print("7. Email formatting inconsistencies")
print("8. Invalid data (text in numeric fields)")
print("9. Potential outliers")
print("10. Leading/trailing whitespace")

# Display first few rows
print(f"\nFirst 5 rows of the dataset:")
print(df.head().to_string())

print(f"\nData types:")
print(df.dtypes)

print(f"\nMissing values count:")
print(df.isnull().sum())

print(f"\nDuplicate rows: {df.duplicated().sum()}")