import React from 'react';
import { Helmet } from 'react-helmet';
import StabilityStudiesList from '@/components/stability/StabilityStudiesList';
import { MainLayout } from '@/components/layout/MainLayout';

const StabilityStudiesPage: React.FC = () => {
  return (
    <MainLayout>
      <Helmet>
        <title>Stability Studies | Pharma LIMS</title>
      </Helmet>
      <div className="container py-6">
        <StabilityStudiesList />
      </div>
    </MainLayout>
  );
};

export default StabilityStudiesPage;